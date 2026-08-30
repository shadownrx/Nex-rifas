import { requireUser } from "@/server/auth/require-user";
import { errorToResponse } from "@/server/lib/errors";
import { prisma } from "@/server/db/prisma";
import { RaffleStatus } from "@/generated/prisma/client";

export async function GET() {
  try {
    const user = await requireUser();

    const [total, active, finished] = await Promise.all([
      prisma.raffle.count({ where: { organizerId: user.userId } }),
      prisma.raffle.count({
        where: { organizerId: user.userId, status: RaffleStatus.published },
      }),
      prisma.raffle.count({
        where: { organizerId: user.userId, status: RaffleStatus.drawn },
      }),
    ]);

    return Response.json({ totalRaffles: total, activeRaffles: active, finishedRaffles: finished });
  } catch (error) {
    return errorToResponse(error);
  }
}
