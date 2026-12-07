import { addressSchema, methodSchema } from "../lib/validation";
import { assertActor } from "./authz";
import { db } from "./db";
import { AppError } from "./errors";

export async function checkout(actor: { id: string }, address: unknown, method: unknown, expectedTotal?: number): Promise<{ orderId: string }> {
  const user = await assertActor(actor.id, "BUYER", "SELLER");
  const shipping = addressSchema.parse(address);
  const payment = methodSchema.parse(method);

  return db.$transaction(async (tx) => {
    const items = await tx.cartItem.findMany({ where: { userId: user.id }, include: { product: { include: { seller: true } } } });
    if (items.length === 0) throw new AppError("Tu carrito está vacío.");

    const total = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
    for (const { product, quantity } of items) {
      const unavailable = product.status !== "ACTIVE" || product.pausedByAdmin || product.seller.suspended || product.sellerId === user.id;
      if (unavailable) throw new AppError(`"${product.title}" ya no está disponible. Quítalo del carrito.`);
      // Descuento condicional: nunca deja las existencias en negativo.
      const { count } = await tx.product.updateMany({ where: { id: product.id, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } });
      if (count === 0) throw new AppError(`No quedan suficientes unidades de "${product.title}".`);
    }

    // Si falla aquí, la transacción también deshace el descuento de existencias.
    if (expectedTotal !== undefined && expectedTotal !== total) throw new AppError("El total cambió desde que abriste esta página. Revísalo y confirma de nuevo.");

    const order = await tx.order.create({
      data: {
        buyer: { connect: { id: user.id } },
        address: { create: shipping },
        method: payment,
        total,
        lines: {
          create: items.map(({ product, quantity }) => ({
            product: { connect: { id: product.id } },
            seller: { connect: { id: product.sellerId } },
            title: product.title,
            price: product.price,
            quantity,
          })),
        },
      },
    });
    await tx.cartItem.deleteMany({ where: { userId: user.id } });
    return { orderId: order.id };
  });
}

export async function listOrders(actor: { id: string }) {
  const user = await assertActor(actor.id, "BUYER", "SELLER");
  return db.order.findMany({
    where: { buyerId: user.id },
    include: { address: true, lines: { include: { product: { include: { images: { take: 1, orderBy: { position: "asc" } } } } } } },
    orderBy: { createdAt: "desc" },
  });
}
