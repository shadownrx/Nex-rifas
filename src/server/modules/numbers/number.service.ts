import "server-only";
import { prisma } from "@/server/db/prisma";
import { NumberStatus, type Raffle } from "@/generated/prisma/client";
import { Prisma } from "@/generated/prisma/client";
import { AppError, ConflictError, ForbiddenError, NotFoundError } from "@/server/lib/errors";

/**
 * Libera reservas vencidas de una rifa. Se llama de forma perezosa antes de leer/reservar
 * en lugar de depender de un cron: cualquier lectura deja el estado consistente.
 */
export async function releaseExpiredReservations(
  tx: Prisma.TransactionClient,
  raffleId: string,
) {
  await tx.raffleNumber.updateMany({
    where: {
      raffleId,
      status: NumberStatus.reserved,
      reservationExpiresAt: { lt: new Date() },
    },
    data: {
      status: NumberStatus.available,
      participantId: null,
      reservedAt: null,
      reservationExpiresAt: null,
    },
  });
}

interface ReserveNumbersParams {
  raffleId: string;
  numbers: number[];
  participant: { name: string; phone: string; email?: string };
}

export async function reserveNumbers({ raffleId, numbers, participant }: ReserveNumbersParams) {
  const uniqueNumbers = Array.from(new Set(numbers));

  return prisma.$transaction(async (tx) => {
    const raffle = await tx.raffle.findUnique({ where: { id: raffleId } });
    if (!raffle) throw new NotFoundError("Rifa no encontrada");
    if (raffle.status !== "published") {
      throw new AppError("Esta rifa no está recibiendo reservas en este momento", 409, "raffle_not_open");
    }

    await releaseExpiredReservations(tx, raffleId);

    const participantRecord = await tx.participant.create({
      data: {
        raffleId,
        name: participant.name,
        phone: participant.phone,
        email: participant.email || null,
      },
    });

    const expiresAt = new Date(Date.now() + raffle.reservationTtlMinutes * 60_000);

    const updated = await tx.raffleNumber.updateManyAndReturn({
      where: { raffleId, number: { in: uniqueNumbers }, status: NumberStatus.available },
      data: {
        status: NumberStatus.reserved,
        participantId: participantRecord.id,
        reservedAt: new Date(),
        reservationExpiresAt: expiresAt,
      },
    });

    if (updated.length !== uniqueNumbers.length) {
      const takenNumbers = uniqueNumbers.filter(
        (n) => !updated.some((u) => u.number === n),
      );
      throw new ConflictError(
        "Algunos números ya no están disponibles, elegí otros",
        { unavailableNumbers: takenNumbers },
      );
    }

    return { participant: participantRecord, numbers: updated, reservationExpiresAt: expiresAt };
  });
}

export async function reportPayment({
  raffleId,
  number,
  phone,
}: {
  raffleId: string;
  number: number;
  phone: string;
}) {
  return prisma.$transaction(async (tx) => {
    await releaseExpiredReservations(tx, raffleId);

    const raffleNumber = await tx.raffleNumber.findUnique({
      where: { raffleId_number: { raffleId, number } },
      include: { participant: true },
    });

    if (!raffleNumber) throw new NotFoundError("Número no encontrado");
    if (raffleNumber.status !== NumberStatus.reserved) {
      throw new ConflictError("Este número ya no está en estado reservado");
    }
    if (raffleNumber.participant?.phone.trim() !== phone.trim()) {
      throw new ForbiddenError("El teléfono no coincide con quien reservó este número");
    }

    return tx.raffleNumber.update({
      where: { id: raffleNumber.id },
      data: { status: NumberStatus.payment_reported, paymentReportedAt: new Date() },
    });
  });
}

export async function confirmNumber({
  raffleId,
  number,
  organizerId,
}: {
  raffleId: string;
  number: number;
  organizerId: string;
}) {
  await assertOwnsRaffle(raffleId, organizerId);

  const result = await prisma.raffleNumber.updateMany({
    where: {
      raffleId,
      number,
      status: { in: [NumberStatus.reserved, NumberStatus.payment_reported] },
    },
    data: {
      status: NumberStatus.confirmed,
      confirmedAt: new Date(),
      confirmedById: organizerId,
    },
  });

  if (result.count === 0) {
    throw new ConflictError("El número no está en un estado que se pueda confirmar");
  }
}

export async function rejectNumber({
  raffleId,
  number,
  organizerId,
}: {
  raffleId: string;
  number: number;
  organizerId: string;
}) {
  await assertOwnsRaffle(raffleId, organizerId);

  const result = await prisma.raffleNumber.updateMany({
    where: {
      raffleId,
      number,
      status: { in: [NumberStatus.reserved, NumberStatus.payment_reported] },
    },
    data: {
      status: NumberStatus.available,
      participantId: null,
      reservedAt: null,
      reservationExpiresAt: null,
      paymentReportedAt: null,
    },
  });

  if (result.count === 0) {
    throw new ConflictError("El número no está en un estado que se pueda liberar");
  }
}

async function assertOwnsRaffle(raffleId: string, organizerId: string): Promise<Raffle> {
  const raffle = await prisma.raffle.findUnique({ where: { id: raffleId } });
  if (!raffle) throw new NotFoundError("Rifa no encontrada");
  if (raffle.organizerId !== organizerId) throw new ForbiddenError("Esta rifa no te pertenece");
  return raffle;
}

/** Proyección liviana para la grilla pública: nunca expone datos del participante. */
export async function getPublicNumbersGrid(raffleId: string) {
  await releaseExpiredReservations(prisma, raffleId);
  return prisma.raffleNumber.findMany({
    where: { raffleId },
    select: { number: true, status: true },
    orderBy: { number: "asc" },
  });
}

export async function listNumbers(raffleId: string, status?: NumberStatus) {
  await releaseExpiredReservations(prisma, raffleId);
  return prisma.raffleNumber.findMany({
    where: { raffleId, ...(status ? { status } : {}) },
    include: { participant: true },
    orderBy: { number: "asc" },
  });
}
