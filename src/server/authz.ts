import type { Role } from "../generated/prisma/client";
import { db } from "./db";
import { ForbiddenError } from "./errors";

export { ForbiddenError };
export type Actor = { id: string; name: string; email: string; role: Role };

export async function findActor(userId: string | undefined): Promise<Actor | null> {
  if (!userId) return null;
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || user.suspended) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

/** Relee rol y suspensión en la base: nunca se confía en lo que traiga la sesión. */
export async function assertActor(userId: string | undefined, ...roles: Role[]): Promise<Actor> {
  const actor = await findActor(userId);
  if (!actor || (roles.length > 0 && !roles.includes(actor.role))) throw new ForbiddenError();
  return actor;
}

export function assertOwner(actor: { id: string }, ownerId: string): void {
  if (actor.id !== ownerId) throw new ForbiddenError();
}
