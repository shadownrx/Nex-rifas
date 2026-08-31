import { errorToResponse } from "@/server/lib/errors";
import { getPublicRaffleBySlug } from "@/server/modules/raffles/raffle.service";
import { getPublicNumbersGrid } from "@/server/modules/numbers/number.service";

export async function GET(_request: Request, ctx: RouteContext<"/api/public/raffles/[slug]">) {
  try {
    const { slug } = await ctx.params;
    const raffle = await getPublicRaffleBySlug(slug);
    const numbers = await getPublicNumbersGrid(raffle.id);

    return Response.json({
      id: raffle.id,
      slug: raffle.slug,
      title: raffle.title,
      description: raffle.description,
      coverImageUrl: raffle.coverImageUrl,
      totalNumbers: raffle.totalNumbers,
      numberPrice: raffle.numberPrice,
      currency: raffle.currency,
      drawDate: raffle.drawDate,
      status: raffle.status,
      contactInfo: raffle.contactInfo,
      paymentInstructions: raffle.paymentInstructions,
      reservationTtlMinutes: raffle.reservationTtlMinutes,
      drawCommitmentHash: raffle.drawCommitmentHash,
      prizes: raffle.prizes,
      numbers,
    });
  } catch (error) {
    return errorToResponse(error);
  }
}
