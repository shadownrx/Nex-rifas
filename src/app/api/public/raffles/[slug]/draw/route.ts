import { errorToResponse } from "@/server/lib/errors";
import { getPublicDrawData } from "@/server/modules/draws/draw.service";

export async function GET(_request: Request, ctx: RouteContext<"/api/public/raffles/[slug]/draw">) {
  try {
    const { slug } = await ctx.params;
    const data = await getPublicDrawData(slug);
    return Response.json(data);
  } catch (error) {
    return errorToResponse(error);
  }
}
