import "server-only";
import { getSession } from "./session";
import { UnauthorizedError } from "../lib/errors";

export async function requireUser() {
  const session = await getSession();
  if (!session) {
    throw new UnauthorizedError();
  }
  return session;
}
