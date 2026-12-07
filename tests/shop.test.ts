import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { ForbiddenError } from "@/server/authz";
import { parseSearchParams, searchProducts, getProduct } from "@/server/products";
import { setCartItem, getCart } from "@/server/cart";
import { checkout } from "@/server/orders";
import { address, makeProduct, makeUser, uid } from "./helpers";

describe("catálogo", () => {
  it("tolera parámetros basura", () => {
    expect(parseSearchParams({ page: "-1" }).page).toBe(1);
    expect(parseSearchParams({ page: "abc" }).page).toBe(1);
    expect(parseSearchParams({ page: "1e99" }).page).toBe(1);
    expect(parseSearchParams({ min: "abc", max: "-5" })).toMatchObject({ min: undefined, max: undefined });
    expect(parseSearchParams({ q: ["a", "b"], orden: "x" })).toMatchObject({ q: "a", sort: "recientes" });
  });
  it("oculta pausados y vendedores suspendidos", async () => {
    const tag = `zz${uid()}`;
    const ok = await makeUser("SELLER");
    const bad = await makeUser("SELLER", true);
    const visible = await makeProduct(ok.id, { title: `${tag} uno` });
    const paused = await makeProduct(ok.id, { title: `${tag} dos`, status: "PAUSED" });
    await makeProduct(bad.id, { title: `${tag} tres` });
    const result = await searchProducts(parseSearchParams({ q: tag }));
    expect(result.items.map((p) => p.id)).toEqual([visible.id]);
    expect(await getProduct(paused.id)).toBeNull();
  });
});

describe("carrito y compra", () => {
  it("no permite comprar lo propio, ni al admin, ni cantidades inválidas", async () => {
    const seller = await makeUser("SELLER");
    const admin = await makeUser("ADMIN");
    const buyer = await makeUser();
    const product = await makeProduct(seller.id);
    await expect(setCartItem(seller, product.id, 1)).rejects.toThrow(/propi/i);
    await expect(setCartItem(admin, product.id, 1)).rejects.toThrow(ForbiddenError);
    await expect(setCartItem(buyer, product.id, -1)).rejects.toThrow();
    await expect(setCartItem(buyer, product.id, 1.5)).rejects.toThrow();
    await expect(setCartItem(buyer, product.id, 999)).rejects.toThrow(/disponibles/i);
  });
  it("calcula el total desde la base y vacía el carrito", async () => {
    const seller = await makeUser("SELLER");
    const buyer = await makeUser();
    const product = await makeProduct(seller.id, { price: 2500, stock: 3 });
    await setCartItem(buyer, product.id, 2);
    const { orderId } = await checkout(buyer, address, "PRUEBA_TARJETA");
    expect((await db.order.findUniqueOrThrow({ where: { id: orderId } })).total).toBe(5000);
    expect((await db.product.findUniqueOrThrow({ where: { id: product.id } })).stock).toBe(1);
    expect((await getCart(buyer)).items).toHaveLength(0);
    await expect(checkout(buyer, address, "PRUEBA_TARJETA")).rejects.toThrow(/vacío/i);
  });
  it("la última unidad se vende una sola vez", async () => {
    const seller = await makeUser("SELLER");
    const [a, b] = [await makeUser(), await makeUser()];
    const product = await makeProduct(seller.id, { stock: 1 });
    await setCartItem(a, product.id, 1);
    await setCartItem(b, product.id, 1);
    const results = await Promise.allSettled([checkout(a, address, "PRUEBA_TARJETA"), checkout(b, address, "PRUEBA_TARJETA")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await db.product.findUniqueOrThrow({ where: { id: product.id } })).stock).toBe(0);
  });
  it("rechaza con el título si se pausó después de agregarlo", async () => {
    const seller = await makeUser("SELLER");
    const buyer = await makeUser();
    const product = await makeProduct(seller.id, { title: "Lámpara Sol" });
    await setCartItem(buyer, product.id, 1);
    await db.product.update({ where: { id: product.id }, data: { status: "PAUSED" } });
    await expect(checkout(buyer, address, "PRUEBA_TARJETA")).rejects.toThrow(/Lámpara Sol/);
  });
});
