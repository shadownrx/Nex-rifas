import { requireUser } from "@/server/auth/require-user";
import { errorToResponse } from "@/server/lib/errors";
import { getOwnedRaffle } from "@/server/modules/raffles/raffle.service";
import { listNumbers } from "@/server/modules/numbers/number.service";
import { NumberStatus } from "@/generated/prisma/client";

export async function GET(request: Request, ctx: RouteContext<"/api/raffles/[id]/numbers">) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    await getOwnedRaffle(id, user.userId);

    const statusParam = new URL(request.url).searchParams.get("status");
    const status =
      statusParam && statusParam in NumberStatus ? (statusParam as NumberStatus) : undefined;

    const numbers = await listNumbers(id, status);
    return Response.json({ numbers });
  } catch (error) {
    return errorToResponse(error);
  }
}
