import { z } from "zod";
import { errorToResponse, AppError } from "@/server/lib/errors";
import { rateLimit, getClientIp } from "@/server/lib/rate-limit";
import { getPublicRaffleBySlug } from "@/server/modules/raffles/raffle.service";
import { reportPayment } from "@/server/modules/numbers/number.service";

const bodySchema = z.object({ phone: z.string().trim().min(6).max(30) });

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/public/raffles/[slug]/numbers/[number]/report-payment">,
) {
  try {
    rateLimit(`report-payment:${getClientIp(request)}`, 30, 60_000);
    const { slug, number } = await ctx.params;
    const parsedNumber = Number(number);
    if (!Number.isInteger(parsedNumber)) throw new AppError("Número inválido");

    const raffle = await getPublicRaffleBySlug(slug);
    const { phone } = bodySchema.parse(await request.json());

    const updated = await reportPayment({ raffleId: raffle.id, number: parsedNumber, phone });
    return Response.json({ number: updated.number, status: updated.status });
  } catch (error) {
    return errorToResponse(error);
  }
}
