import { prisma } from "@/server/db/prisma";
import { hashPassword } from "@/server/auth/password";
import { createSessionToken, setSessionCookie } from "@/server/auth/session";
import { registerSchema } from "@/lib/validation/auth";
import { AppError, errorToResponse } from "@/server/lib/errors";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new AppError("Ya existe una cuenta con ese email", 409, "email_taken");
    }

    const passwordHash = await hashPassword(input.password);
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        name: input.name,
        phone: input.phone || null,
      },
    });

    const token = await createSessionToken({ userId: user.id, email: user.email, name: user.name });
    await setSessionCookie(token);

    return Response.json({ id: user.id, name: user.name, email: user.email });
  } catch (error) {
    return errorToResponse(error);
  }
}
