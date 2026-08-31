import { prisma } from "@/server/db/prisma";
import { verifyPassword } from "@/server/auth/password";
import { createSessionToken, setSessionCookie } from "@/server/auth/session";
import { loginSchema } from "@/lib/validation/auth";
import { AppError, errorToResponse } from "@/server/lib/errors";

// Hash bcrypt válido de una contraseña que nadie usa; sirve solo para igualar el tiempo
// de respuesta cuando el email no existe (evita filtrar por timing si un email está registrado).
const DUMMY_HASH = "$2b$12$K8Y1WQ8Zz1r7c1o1p6r0Qe1n1x1u1v1w1x1y1z1a1b1c1d1e1f1g1h";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = loginSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { email: input.email } });
    // Comparamos siempre contra un hash (real o dummy) para no filtrar por timing si el email existe.
    const valid = await verifyPassword(input.password, user?.passwordHash ?? DUMMY_HASH);

    if (!user || !valid) {
      throw new AppError("Email o contraseña incorrectos", 401, "invalid_credentials");
    }

    const token = await createSessionToken({ userId: user.id, email: user.email, name: user.name });
    await setSessionCookie(token);

    return Response.json({ id: user.id, name: user.name, email: user.email });
  } catch (error) {
    return errorToResponse(error);
  }
}
