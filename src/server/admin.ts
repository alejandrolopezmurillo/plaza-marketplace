import { categorySchema, normalize } from "../lib/validation";
import { assertActor } from "./authz";
import { db } from "./db";
import { AppError } from "./errors";

const asAdmin = (actor: { id: string }) => assertActor(actor.id, "ADMIN");
const audit = (actorId: string, action: string, target: string) => db.auditLog.create({ data: { actorId, action, target } });

export async function setSuspended(actor: { id: string }, userId: string, suspended: boolean) {
  const admin = await asAdmin(actor);
  if (admin.id === userId) throw new AppError("No puedes suspender tu propia cuenta.");
  const user = await db.user.update({ where: { id: userId }, data: { suspended } });
  await audit(admin.id, suspended ? "Suspendió usuario" : "Reactivó usuario", user.email);
}

export async function setProductPaused(actor: { id: string }, productId: string, paused: boolean) {
  const admin = await asAdmin(actor);
  const product = await db.product.update({ where: { id: productId }, data: { status: paused ? "PAUSED" : "ACTIVE", pausedByAdmin: paused } });
  await audit(admin.id, paused ? "Pausó publicación" : "Reactivó publicación", product.title);
}

export async function saveCategory(actor: { id: string }, input: unknown) {
  const admin = await asAdmin(actor);
  const { id, name, icon } = categorySchema.parse(input);
  const slug = normalize(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new AppError("Escribe un nombre con letras o números.");
  const clash = await db.category.findUnique({ where: { slug } });
  if (clash && clash.id !== id) throw new AppError("Ya existe una categoría con ese nombre.");
  if (id) await db.category.update({ where: { id }, data: { name, icon, slug } });
  else await db.category.create({ data: { name, icon, slug } });
  await audit(admin.id, id ? "Editó categoría" : "Creó categoría", name);
}

export async function listAudit(actor: { id: string }) {
  await asAdmin(actor);
  return db.auditLog.findMany({ include: { actor: { select: { email: true } } }, orderBy: { createdAt: "desc" }, take: 100 });
}

export async function adminOverview(actor: { id: string }) {
  await asAdmin(actor);
  const [users, products, sales, categories] = await Promise.all([
    db.user.findMany({ select: { id: true, name: true, email: true, role: true, suspended: true }, orderBy: { createdAt: "asc" }, take: 200 }),
    db.product.findMany({ select: { id: true, title: true, price: true, status: true, pausedByAdmin: true, seller: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 200 }),
    db.orderLine.findMany({ include: { order: { include: { buyer: { select: { name: true } } } }, seller: { select: { name: true } } }, orderBy: { order: { createdAt: "desc" } }, take: 200 }),
    db.category.findMany({ orderBy: { name: "asc" } }),
  ]);
  return { users, products, sales, categories };
}
