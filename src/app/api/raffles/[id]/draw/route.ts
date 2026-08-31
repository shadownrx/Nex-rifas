import { requireUser } from "@/server/auth/require-user";
import { errorToResponse } from "@/server/lib/errors";
import { executeDraw } from "@/server/modules/draws/draw.service";

export async function POST(_request: Request, ctx: RouteContext<"/api/raffles/[id]/draw">) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const draws = await executeDraw(id, user.userId);
    return Response.json({ draws });
  } catch (error) {
    return errorToResponse(error);
  }
}
