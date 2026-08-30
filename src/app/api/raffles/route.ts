import { requireUser } from "@/server/auth/require-user";
import { errorToResponse } from "@/server/lib/errors";
import { createRaffleSchema } from "@/lib/validation/raffle";
import { createRaffle, listOrganizerRaffles } from "@/server/modules/raffles/raffle.service";

export async function GET() {
  try {
    const user = await requireUser();
    const raffles = await listOrganizerRaffles(user.userId);
    return Response.json({ raffles });
  } catch (error) {
    return errorToResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const input = createRaffleSchema.parse(body);
    const raffle = await createRaffle(user.userId, input);
    return Response.json(raffle, { status: 201 });
  } catch (error) {
    return errorToResponse(error);
  }
}
