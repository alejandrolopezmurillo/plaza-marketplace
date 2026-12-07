import bcrypt from "bcryptjs";
import { registerSchema } from "../lib/validation";
import { assertActor } from "./authz";
import { db } from "./db";
import { hitRateLimit } from "./rate-limit";
import { AppError } from "./errors";

const COST = 12;
const DUMMY_HASH = bcrypt.hashSync("plaza-relleno-sin-uso", COST);

/**
 * X-Forwarded-For lo puede inventar el cliente: solo se usa detrás de un proxy propio (TRUST_PROXY=1),
 * y entonces vale el último valor, que es el que añade ese proxy. Sin él hay un tope general.
 */
export function registrationLimit(forwardedFor: string | null, trustProxy: boolean) {
  const ip = trustProxy ? forwardedFor?.split(",").at(-1)?.trim() : undefined;
  return ip ? { key: `register:${ip}`, max: 10 } : { key: "register:general", max: 50 };
}

export async function registerUser(input: unknown, limit?: { key: string; max: number }) {
  const { name, email, password } = registerSchema.parse(input);
  // Se cuenta tras validar: equivocarse al escribir no gasta intentos.
  if (limit && (await hitRateLimit(limit.key, limit.max, 60 * 60_000))) throw new AppError("Demasiados registros. Inténtalo más tarde.");
  if (await db.user.findUnique({ where: { email } })) throw new AppError("Ya existe una cuenta con ese correo.");
  return db.user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, COST) }, select: { id: true } });
}

export async function verifyCredentials(email: string, password: string) {
  const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  // Se compara siempre, exista o no la cuenta, para no revelarlo por el tiempo de respuesta.
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid || user.suspended) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

/** Cada intento cuenta antes de comprobar (así una ráfaga no lo esquiva); un ingreso correcto borra la cuenta. */
export async function loginWithLimit(email: string, password: string) {
  const key = `login:${email.trim().toLowerCase()}`;
  if (await hitRateLimit(key, 5, 15 * 60_000)) return null;
  const user = await verifyCredentials(email, password);
  if (user) await db.rateLimit.deleteMany({ where: { key } });
  return user;
}

export async function becomeSeller(actor: { id: string }) {
  await assertActor(actor.id, "BUYER");
  await db.user.update({ where: { id: actor.id }, data: { role: "SELLER" } });
}
