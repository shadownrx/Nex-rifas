import { errorToResponse } from "@/server/lib/errors";
import { rateLimit, getClientIp } from "@/server/lib/rate-limit";
import { reserveNumbersSchema } from "@/lib/validation/raffle";
import { getPublicRaffleBySlug } from "@/server/modules/raffles/raffle.service";
import { reserveNumbers } from "@/server/modules/numbers/number.service";

export async function POST(request: Request, ctx: RouteContext<"/api/public/raffles/[slug]/reserve">) {
  try {
    rateLimit(`reserve:${getClientIp(request)}`, 20, 60_000);
    const { slug } = await ctx.params;
    const raffle = await getPublicRaffleBySlug(slug);
    const body = await request.json();
    const input = reserveNumbersSchema.parse(body);

    const result = await reserveNumbers({
      raffleId: raffle.id,
      numbers: input.numbers,
      participant: input.participant,
    });

    return Response.json({
      participantId: result.participant.id,
      numbers: result.numbers.map((n) => n.number),
      reservationExpiresAt: result.reservationExpiresAt,
    });
  } catch (error) {
    return errorToResponse(error);
  }
}
