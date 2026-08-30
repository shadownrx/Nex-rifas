import { requireUser } from "@/server/auth/require-user";
import { errorToResponse } from "@/server/lib/errors";
import { updateRaffleSchema } from "@/lib/validation/raffle";
import { getRaffleDetailForOrganizer, updateRaffle } from "@/server/modules/raffles/raffle.service";

export async function GET(_request: Request, ctx: RouteContext<"/api/raffles/[id]">) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const detail = await getRaffleDetailForOrganizer(id, user.userId);
    return Response.json(detail);
  } catch (error) {
    return errorToResponse(error);
  }
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/raffles/[id]">) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = await request.json();
    const input = updateRaffleSchema.parse(body);
    const raffle = await updateRaffle(id, user.userId, input);
    return Response.json(raffle);
  } catch (error) {
    return errorToResponse(error);
  }
}
