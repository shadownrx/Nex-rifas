import { requireUser } from "@/server/auth/require-user";
import { errorToResponse } from "@/server/lib/errors";
import { publishRaffle } from "@/server/modules/raffles/raffle.service";

export async function POST(_request: Request, ctx: RouteContext<"/api/raffles/[id]/publish">) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const raffle = await publishRaffle(id, user.userId);
    return Response.json(raffle);
  } catch (error) {
    return errorToResponse(error);
  }
}
