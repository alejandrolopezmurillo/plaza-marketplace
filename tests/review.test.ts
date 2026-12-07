import { describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { db } from "@/server/db";
import { loginWithLimit } from "@/server/users";
import { addToCart, getCart } from "@/server/cart";
import { checkout } from "@/server/orders";
import { address, makeProduct, makeUser } from "./helpers";

describe("hallazgos de la revisión", () => {
  it("los ingresos correctos no bloquean la cuenta; los fallidos sí", async () => {
    const user = await makeUser();
    await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash("clave-correcta-1", 4) } });
    for (let i = 0; i < 8; i++) expect(await loginWithLimit(user.email, "clave-correcta-1")).not.toBeNull();
    for (let i = 0; i < 5; i++) expect(await loginWithLimit(user.email, "mala-mala-mala")).toBeNull();
    expect(await loginWithLimit(user.email, "clave-correcta-1")).toBeNull();
  }, 20_000);
  it("agregar suma a lo que ya había", async () => {
    const seller = await makeUser("SELLER");
    const buyer = await makeUser();
    const product = await makeProduct(seller.id, { stock: 4 });
    await addToCart(buyer, product.id, 3);
    await addToCart(buyer, product.id, 1);
    expect((await getCart(buyer)).items[0].quantity).toBe(4);
    await expect(addToCart(buyer, product.id, 1)).rejects.toThrow(/disponibles/);
    await expect(addToCart(buyer, product.id, 0)).rejects.toThrow();
  });
  it("no compra si el total cambió desde que se mostró", async () => {
    const seller = await makeUser("SELLER");
    const buyer = await makeUser();
    const product = await makeProduct(seller.id, { price: 1000 });
    await addToCart(buyer, product.id, 1);
    await db.product.update({ where: { id: product.id }, data: { price: 2000 } });
    await expect(checkout(buyer, address, "PRUEBA_TARJETA", 1000)).rejects.toThrow(/cambió/);
    expect((await db.product.findUniqueOrThrow({ where: { id: product.id } })).stock).toBe(5);
  });
});
