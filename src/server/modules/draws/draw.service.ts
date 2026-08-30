import "server-only";
import crypto from "node:crypto";
import { prisma } from "@/server/db/prisma";
import { NumberStatus, RaffleStatus } from "@/generated/prisma/client";
import { AppError, ForbiddenError, NotFoundError } from "@/server/lib/errors";

/**
 * Algoritmo de sorteo verificable (commit-reveal):
 *
 * 1. Al publicar la rifa se genera `seed` (32 bytes random) y se guarda solo su
 *    commitment: sha256(seed:raffleId), publicado desde antes del sorteo.
 * 2. Al ejecutar el sorteo se toma el snapshot ordenado de números `confirmed`
 *    y se deriva `drawSeed = HMAC-SHA256(seed, raffleId:sortedNumbers)`.
 * 3. Se eligen los ganadores con un Fisher-Yates parcial determinista, generando
 *    bytes pseudoaleatorios sin sesgo vía HMAC en modo contador (rejection sampling).
 *
 * Cualquiera puede recalcular el resultado con estos mismos pasos usando los datos
 * publicados en /r/[slug]/sorteo (seed, commitmentHash, algorithmVersion, snapshot).
 */
export const ALGORITHM_VERSION = "nex-rifas-draw-v1";

export function generateCommitment(raffleId: string) {
  const seed = crypto.randomBytes(32).toString("hex");
  const commitmentHash = sha256Hex(`${seed}:${raffleId}`);
  return { seed, commitmentHash };
}

function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function deriveDrawSeed(seed: string, raffleId: string, sortedNumbers: number[]): string {
  return crypto
    .createHmac("sha256", Buffer.from(seed, "hex"))
    .update(`${raffleId}:${sortedNumbers.join(",")}`)
    .digest("hex");
}

/** Entero sin sesgo en [0, max) derivado de HMAC(key, `${counter}:${attempt}`), por rejection sampling. */
function unbiasedRandomInt(key: Buffer, counter: number, max: number): number {
  const limit = Math.floor(0x100000000 / max) * max;
  for (let attempt = 0; ; attempt++) {
    const digest = crypto.createHmac("sha256", key).update(`${counter}:${attempt}`).digest();
    const value = digest.readUInt32BE(0);
    if (value < limit) return value % max;
  }
}

/** Fisher-Yates parcial determinista: elige `count` ganadores sin reemplazo de `pool`. */
export function pickWinners(pool: number[], count: number, drawSeedHex: string): number[] {
  const arr = [...pool];
  const key = Buffer.from(drawSeedHex, "hex");
  const winners: number[] = [];
  for (let i = 0; i < count; i++) {
    const remaining = arr.length - i;
    const j = i + unbiasedRandomInt(key, i, remaining);
    [arr[i], arr[j]] = [arr[j], arr[i]];
    winners.push(arr[i]);
  }
  return winners;
}

export async function executeDraw(raffleId: string, organizerId: string) {
  const raffle = await prisma.raffle.findUnique({
    where: { id: raffleId },
    include: { prizes: { orderBy: { position: "asc" } } },
  });
  if (!raffle) throw new NotFoundError("Rifa no encontrada");
  if (raffle.organizerId !== organizerId) throw new ForbiddenError("Esta rifa no te pertenece");

  if (raffle.status !== RaffleStatus.published && raffle.status !== RaffleStatus.closed) {
    throw new AppError("La rifa debe estar publicada o cerrada para sortear", 409, "invalid_status");
  }
  if (new Date() < raffle.drawDate) {
    throw new AppError("Todavía no llegó la fecha del sorteo", 409, "draw_not_due");
  }
  if (!raffle.drawSeed || !raffle.drawCommitmentHash) {
    throw new AppError("La rifa no tiene un compromiso de sorteo generado", 409, "missing_commitment");
  }

  const existingDraws = await prisma.draw.count({ where: { raffleId } });
  if (existingDraws > 0) {
    throw new AppError("El sorteo de esta rifa ya fue ejecutado", 409, "already_drawn");
  }

  if (raffle.prizes.length === 0) {
    throw new AppError("La rifa no tiene premios cargados", 409, "no_prizes");
  }

  const eligible = await prisma.raffleNumber.findMany({
    where: { raffleId, status: NumberStatus.confirmed },
    select: { number: true, participantId: true },
    orderBy: { number: "asc" },
  });

  if (eligible.length < raffle.prizes.length) {
    throw new AppError(
      "No hay suficientes números confirmados para sortear todos los premios",
      409,
      "not_enough_confirmed_numbers",
    );
  }

  const sortedNumbers = eligible.map((e) => e.number);
  const drawSeedHex = deriveDrawSeed(raffle.drawSeed, raffleId, sortedNumbers);
  const winningNumbers = pickWinners(sortedNumbers, raffle.prizes.length, drawSeedHex);
  const byNumber = new Map(eligible.map((e) => [e.number, e.participantId]));

  return prisma.$transaction(async (tx) => {
    const draws = [];
    for (let i = 0; i < raffle.prizes.length; i++) {
      const prize = raffle.prizes[i];
      const winningNumber = winningNumbers[i];
      const participantId = byNumber.get(winningNumber)!;

      const draw = await tx.draw.create({
        data: {
          raffleId,
          prizeId: prize.id,
          seed: raffle.drawSeed!,
          commitmentHash: raffle.drawCommitmentHash!,
          algorithmVersion: ALGORITHM_VERSION,
          eligibleNumbersSnapshot: sortedNumbers,
          winningNumber,
          participantId,
          executedById: organizerId,
        },
        include: { participant: true, prize: true },
      });
      draws.push(draw);

      await tx.raffleNumber.update({
        where: { raffleId_number: { raffleId, number: winningNumber } },
        data: { status: NumberStatus.winner },
      });
    }

    await tx.raffle.update({ where: { id: raffleId }, data: { status: RaffleStatus.drawn } });

    return draws;
  });
}

export async function getPublicDrawData(slug: string) {
  const raffle = await prisma.raffle.findUnique({
    where: { slug },
    select: {
      id: true,
      title: true,
      status: true,
      drawDate: true,
      drawCommitmentHash: true,
      drawSeed: true,
      draws: {
        orderBy: { executedAt: "asc" },
        include: { prize: true, participant: { select: { name: true } } },
      },
    },
  });
  if (!raffle) throw new NotFoundError("Rifa no encontrada");

  return {
    raffleId: raffle.id,
    title: raffle.title,
    status: raffle.status,
    drawDate: raffle.drawDate,
    commitmentHash: raffle.drawCommitmentHash,
    // La semilla solo se revela públicamente una vez ejecutado el sorteo.
    seed: raffle.status === RaffleStatus.drawn ? raffle.drawSeed : null,
    algorithmVersion: ALGORITHM_VERSION,
    draws: raffle.draws.map((d) => ({
      prize: d.prize ? { title: d.prize.title } : null,
      winningNumber: d.winningNumber,
      winnerName: d.participant.name,
      eligibleNumbersSnapshot: d.eligibleNumbersSnapshot,
      commitmentHash: d.commitmentHash,
      seed: d.seed,
      algorithmVersion: d.algorithmVersion,
      executedAt: d.executedAt,
    })),
  };
}
