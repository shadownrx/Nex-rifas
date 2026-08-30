import "server-only";
import { prisma } from "@/server/db/prisma";
import { NumberStatus, RaffleStatus } from "@/generated/prisma/client";
import { generateRaffleSlug } from "@/lib/utils";
import { AppError, ForbiddenError, NotFoundError } from "@/server/lib/errors";
import type { CreateRaffleInput, UpdateRaffleInput } from "@/lib/validation/raffle";
import { generateCommitment } from "@/server/modules/draws/draw.service";

const NUMBER_CREATION_CHUNK = 5000;

export async function createRaffle(organizerId: string, input: CreateRaffleInput) {
  const slug = generateRaffleSlug(input.title);

  return prisma.$transaction(
    async (tx) => {
      const raffle = await tx.raffle.create({
        data: {
          organizerId,
          slug,
          title: input.title,
          description: input.description,
          coverImageUrl: input.coverImageUrl || null,
          totalNumbers: input.totalNumbers,
          numberPrice: input.numberPrice,
          currency: input.currency,
          drawDate: input.drawDate,
          contactInfo: input.contactInfo,
          paymentInstructions: input.paymentInstructions,
          reservationTtlMinutes: input.reservationTtlMinutes,
          prizes: {
            create: input.prizes.map((prize, index) => ({
              title: prize.title,
              description: prize.description || null,
              imageUrl: prize.imageUrl || null,
              position: index,
            })),
          },
        },
      });

      for (let start = 0; start < input.totalNumbers; start += NUMBER_CREATION_CHUNK) {
        const end = Math.min(start + NUMBER_CREATION_CHUNK, input.totalNumbers);
        await tx.raffleNumber.createMany({
          data: Array.from({ length: end - start }, (_, i) => ({
            raffleId: raffle.id,
            number: start + i,
          })),
        });
      }

      return raffle;
    },
    { timeout: 60_000 },
  );
}

export async function updateRaffle(raffleId: string, organizerId: string, input: UpdateRaffleInput) {
  const raffle = await getOwnedRaffle(raffleId, organizerId);

  if (raffle.status !== RaffleStatus.draft) {
    const soldCount = await prisma.raffleNumber.count({
      where: { raffleId, status: { not: NumberStatus.available } },
    });
    if (soldCount > 0) {
      throw new AppError(
        "No se puede editar una rifa publicada con números vendidos o reservados",
        409,
        "raffle_locked",
      );
    }
  }

  return prisma.raffle.update({
    where: { id: raffleId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.coverImageUrl !== undefined ? { coverImageUrl: input.coverImageUrl || null } : {}),
      ...(input.numberPrice !== undefined ? { numberPrice: input.numberPrice } : {}),
      ...(input.currency !== undefined ? { currency: input.currency } : {}),
      ...(input.drawDate !== undefined ? { drawDate: input.drawDate } : {}),
      ...(input.contactInfo !== undefined ? { contactInfo: input.contactInfo } : {}),
      ...(input.paymentInstructions !== undefined
        ? { paymentInstructions: input.paymentInstructions }
        : {}),
      ...(input.reservationTtlMinutes !== undefined
        ? { reservationTtlMinutes: input.reservationTtlMinutes }
        : {}),
    },
  });
}

export async function publishRaffle(raffleId: string, organizerId: string) {
  const raffle = await getOwnedRaffle(raffleId, organizerId);
  if (raffle.status !== RaffleStatus.draft) {
    throw new AppError("Solo se puede publicar una rifa en borrador", 409, "invalid_status");
  }

  const { commitmentHash, seed } = generateCommitment(raffleId);

  return prisma.raffle.update({
    where: { id: raffleId },
    data: {
      status: RaffleStatus.published,
      publishedAt: new Date(),
      drawCommitmentHash: commitmentHash,
      // La semilla queda guardada pero nunca se expone públicamente hasta ejecutar el sorteo.
      drawSeed: seed,
    },
  });
}

export async function closeRaffle(raffleId: string, organizerId: string) {
  const raffle = await getOwnedRaffle(raffleId, organizerId);
  if (raffle.status !== RaffleStatus.published) {
    throw new AppError("Solo se puede cerrar una rifa publicada", 409, "invalid_status");
  }
  return prisma.raffle.update({ where: { id: raffleId }, data: { status: RaffleStatus.closed } });
}

export async function cancelRaffle(raffleId: string, organizerId: string) {
  await getOwnedRaffle(raffleId, organizerId);
  return prisma.raffle.update({ where: { id: raffleId }, data: { status: RaffleStatus.cancelled } });
}

export async function getOwnedRaffle(raffleId: string, organizerId: string) {
  const raffle = await prisma.raffle.findUnique({ where: { id: raffleId } });
  if (!raffle) throw new NotFoundError("Rifa no encontrada");
  if (raffle.organizerId !== organizerId) throw new ForbiddenError("Esta rifa no te pertenece");
  return raffle;
}

export async function getRaffleDetailForOrganizer(raffleId: string, organizerId: string) {
  const raffle = await getOwnedRaffle(raffleId, organizerId);
  const [prizes, numberStats] = await Promise.all([
    prisma.prize.findMany({ where: { raffleId }, orderBy: { position: "asc" } }),
    prisma.raffleNumber.groupBy({ by: ["status"], where: { raffleId }, _count: true }),
  ]);

  const stats = Object.fromEntries(
    Object.values(NumberStatus).map((status) => [status, 0]),
  ) as Record<NumberStatus, number>;
  for (const row of numberStats) {
    stats[row.status] = row._count;
  }

  return { raffle, prizes, stats };
}

export async function listOrganizerRaffles(organizerId: string) {
  const raffles = await prisma.raffle.findMany({
    where: { organizerId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { numbers: { where: { status: NumberStatus.confirmed } } } } },
  });
  return raffles;
}

export async function getPublicRaffleBySlug(slug: string) {
  const raffle = await prisma.raffle.findUnique({
    where: { slug },
    include: { prizes: { orderBy: { position: "asc" } } },
  });
  if (!raffle || raffle.status === RaffleStatus.draft) {
    throw new NotFoundError("Rifa no encontrada");
  }
  return raffle;
}
