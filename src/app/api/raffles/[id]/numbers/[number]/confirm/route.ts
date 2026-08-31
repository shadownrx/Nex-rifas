import { requireUser } from "@/server/auth/require-user";
import { errorToResponse, AppError } from "@/server/lib/errors";
import { confirmNumber } from "@/server/modules/numbers/number.service";

export async function POST(
  _request: Request,
  ctx: RouteContext<"/api/raffles/[id]/numbers/[number]/confirm">,
) {
  try {
    const user = await requireUser();
    const { id, number } = await ctx.params;
    const parsedNumber = Number(number);
    if (!Number.isInteger(parsedNumber)) throw new AppError("Número inválido");

    await confirmNumber({ raffleId: id, number: parsedNumber, organizerId: user.userId });
    return Response.json({ ok: true });
  } catch (error) {
    return errorToResponse(error);
  }
}
