import "server-only";
import { AppError } from "./errors";

/**
 * Rate limit en memoria, por proceso. Suficiente para un único servidor en V1;
 * si se despliega en múltiples instancias habría que moverlo a Redis.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    throw new AppError("Demasiadas solicitudes, esperá un momento e intentá de nuevo", 429, "rate_limited");
  }
}

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  return "unknown";
}
