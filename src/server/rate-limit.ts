import { db } from "./db";

/** Cuenta un intento y devuelve true si ya se superó el máximo en la ventana. */
export async function hitRateLimit(key: string, max: number, windowMs: number): Promise<boolean> {
  const now = new Date();
  await db.rateLimit.deleteMany({ where: { key, resetAt: { lte: now } } });
  const entry = await db.rateLimit.upsert({
    where: { key },
    create: { key, count: 1, resetAt: new Date(now.getTime() + windowMs) },
    update: { count: { increment: 1 } },
  });
  return entry.count > max;
}
