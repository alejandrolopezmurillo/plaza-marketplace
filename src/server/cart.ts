import { quantitySchema } from "../lib/validation";
import { assertActor } from "./authz";
import { db } from "./db";
import { AppError } from "./errors";
import { cardInclude, visibleWhere } from "./products";

/** Fija la cantidad de un producto; 0 lo quita. */
export async function setCartItem(actor: { id: string }, productId: string, quantity: number) {
  const user = await assertActor(actor.id, "BUYER", "SELLER");
  const qty = quantitySchema.parse(quantity);
  const key = { userId_productId: { userId: user.id, productId } };
  if (qty === 0) {
    await db.cartItem.deleteMany({ where: { userId: user.id, productId } });
    return;
  }
  const product = await db.product.findFirst({ where: { id: productId, ...visibleWhere } });
  if (!product) throw new AppError("Este producto ya no está disponible.");
  if (product.sellerId === user.id) throw new AppError("No puedes comprar tu propio producto.");
  if (qty > product.stock) throw new AppError(`Solo hay ${product.stock} disponibles.`);
  await db.cartItem.upsert({ where: key, create: { userId: user.id, productId, quantity: qty }, update: { quantity: qty } });
}

/** Suma unidades a las que ya están en el carrito. */
export async function addToCart(actor: { id: string }, productId: string, quantity: number) {
  const user = await assertActor(actor.id, "BUYER", "SELLER");
  const extra = quantitySchema.min(1, "La cantidad es demasiado baja.").parse(quantity);
  const current = await db.cartItem.findUnique({ where: { userId_productId: { userId: user.id, productId } } });
  await setCartItem(user, productId, (current?.quantity ?? 0) + extra);
}

export async function getCart(actor: { id: string }) {
  const user = await assertActor(actor.id, "BUYER", "SELLER");
  const items = await db.cartItem.findMany({
    where: { userId: user.id },
    include: { product: { include: { ...cardInclude, seller: { select: { suspended: true } } } } },
    orderBy: { productId: "asc" },
  });
  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  return { items, total };
}
