import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { ForbiddenError } from "@/server/authz";
import { createProduct, updateProduct, setOwnStatus, advanceLine } from "@/server/seller";
import { saveImage } from "@/server/uploads";
import { setSuspended, setProductPaused, saveCategory, listAudit } from "@/server/admin";
import { setCartItem } from "@/server/cart";
import { checkout } from "@/server/orders";
import { address, makeCategory, makeProduct, makeUser, uid } from "./helpers";

const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEklEQVQImWOIsr8QZX+BAUIBACWyBaXL1KtiAAAAAElFTkSuQmCC", "base64");
const png = (size = PIXEL.length) => {
  const bytes = new Uint8Array(size);
  bytes.set(PIXEL);
  return new File([bytes], "a.png", { type: "image/png" });
};
const input = async () => ({ title: "Silla de roble", description: "Una silla muy cómoda y firme", price: "50000", stock: "3", condition: "NEW", categoryId: (await makeCategory()).id });

describe("vendedor", () => {
  it("no edita lo ajeno ni publica siendo comprador", async () => {
    const owner = await makeUser("SELLER");
    const other = await makeUser("SELLER");
    const buyer = await makeUser();
    const product = await makeProduct(owner.id);
    await expect(updateProduct(other, product.id, await input(), [])).rejects.toThrow(ForbiddenError);
    await expect(setOwnStatus(other, product.id, "PAUSED")).rejects.toThrow(ForbiddenError);
    await expect(createProduct(buyer, await input(), [])).rejects.toThrow(ForbiddenError);
  });
  it("rechaza fotos falsas, grandes o de más", async () => {
    const seller = await makeUser("SELLER");
    await expect(saveImage(new File(["hola"], "a.jpg", { type: "image/jpeg" }))).rejects.toThrow(/JPG/);
    await expect(saveImage(png(2 * 1024 * 1024 + 1))).rejects.toThrow(/2 MB/);
    await expect(createProduct(seller, await input(), Array.from({ length: 6 }, () => png()))).rejects.toThrow(/5/);
    expect(await saveImage(png())).toMatch(/^\/fotos\/[a-f0-9-]+\.png$/);
  });
  it("rechaza precios inválidos", async () => {
    const seller = await makeUser("SELLER");
    for (const price of ["-1", "abc", "1.5", "999999999999"]) {
      await expect(createProduct(seller, { ...(await input()), price }, [])).rejects.toThrow();
    }
  });
  it("no reactiva lo pausado por el admin", async () => {
    const seller = await makeUser("SELLER");
    const admin = await makeUser("ADMIN");
    const product = await makeProduct(seller.id);
    await setProductPaused(admin, product.id, true);
    await expect(setOwnStatus(seller, product.id, "ACTIVE")).rejects.toThrow(ForbiddenError);
  });
  it("avanza solo PAID → SHIPPED → DELIVERED y solo el dueño", async () => {
    const seller = await makeUser("SELLER");
    const other = await makeUser("SELLER");
    const buyer = await makeUser();
    const product = await makeProduct(seller.id);
    await setCartItem(buyer, product.id, 1);
    const { orderId } = await checkout(buyer, address, "PRUEBA_TARJETA");
    const line = await db.orderLine.findFirstOrThrow({ where: { orderId } });
    await expect(advanceLine(other, line.id)).rejects.toThrow(ForbiddenError);
    expect((await advanceLine(seller, line.id)).status).toBe("SHIPPED");
    expect((await advanceLine(seller, line.id)).status).toBe("DELIVERED");
    await expect(advanceLine(seller, line.id)).rejects.toThrow();
  });
});

describe("administración", () => {
  it("exige admin, no permite autosuspenderse y deja registro", async () => {
    const admin = await makeUser("ADMIN");
    const seller = await makeUser("SELLER");
    const product = await makeProduct(seller.id);
    await expect(setSuspended(seller, admin.id, true)).rejects.toThrow(ForbiddenError);
    await expect(setProductPaused(seller, product.id, true)).rejects.toThrow(ForbiddenError);
    await expect(saveCategory(seller, { name: "X", icon: "📦" })).rejects.toThrow(ForbiddenError);
    await expect(listAudit(seller)).rejects.toThrow(ForbiddenError);
    await expect(setSuspended(admin, admin.id, true)).rejects.toThrow(/propia/i);
    await setSuspended(admin, seller.id, true);
    await setProductPaused(admin, product.id, true);
    await saveCategory(admin, { name: `Nueva ${uid()}`, icon: "📦" });
    expect((await listAudit(admin)).filter((e) => e.actorId === admin.id)).toHaveLength(3);
  });
});
