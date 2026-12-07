import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { setProductPaused } from "@/server/admin";
import { addToCart, getCart } from "@/server/cart";
import { getProduct } from "@/server/products";
import { createProduct, setOwnStatus, updateProduct } from "@/server/seller";
import { saveImage, uploadDir } from "@/server/uploads";
import { registrationLimit } from "@/server/users";
import { makeCategory, makeProduct, makeUser } from "./helpers";

const photo = async () => {
  const bytes = await sharp({ create: { width: 8, height: 4, channels: 3, background: "red" } })
    .jpeg().withExif({ IFD0: { Copyright: "secreto-gps" } }).toBuffer();
  return new File([new Uint8Array(bytes)], "a.jpg", { type: "image/jpeg" });
};
const onDisk = (url: string) => path.join(uploadDir(), path.basename(url));

describe("carrito", () => {
  it("no suma lo que ya no está disponible y dice por qué", async () => {
    const seller = await makeUser("SELLER");
    const buyer = await makeUser();
    const ok = await makeProduct(seller.id, { price: 1000 });
    const paused = await makeProduct(seller.id, { price: 5000 });
    const short = await makeProduct(seller.id, { price: 7000, stock: 3 });
    await addToCart(buyer, ok.id, 2);
    await addToCart(buyer, paused.id, 1);
    await addToCart(buyer, short.id, 3);
    await db.product.update({ where: { id: paused.id }, data: { status: "PAUSED" } });
    await db.product.update({ where: { id: short.id }, data: { stock: 1 } });
    const cart = await getCart(buyer);
    const problem = (id: string) => cart.items.find((i) => i.productId === id)!.problem;
    expect(cart.total).toBe(2000);
    expect(cart.blocked).toBe(true);
    expect(problem(ok.id)).toBeNull();
    expect(problem(paused.id)).toMatch(/ya no está disponible/);
    expect(problem(short.id)).toMatch(/Solo queda 1/);
  });
});

describe("pausas", () => {
  it("quitar la pausa del admin respeta la pausa del vendedor", async () => {
    const seller = await makeUser("SELLER");
    const admin = await makeUser("ADMIN");
    const own = await makeProduct(seller.id);
    await setOwnStatus(seller, own.id, "PAUSED");
    await setProductPaused(admin, own.id, true);
    expect(await getProduct(own.id)).toBeNull();
    await setProductPaused(admin, own.id, false);
    expect(await getProduct(own.id)).toBeNull();

    const active = await makeProduct(seller.id);
    await setProductPaused(admin, active.id, true);
    expect(await getProduct(active.id)).toBeNull();
    await setProductPaused(admin, active.id, false);
    expect(await getProduct(active.id)).not.toBeNull();
  });
});

describe("fotos", () => {
  it("se guardan sin metadatos", async () => {
    const url = await saveImage(await photo());
    expect((await sharp(onDisk(url)).metadata()).exif).toBeUndefined();
  });
  it("rechaza un archivo que solo imita la cabecera", async () => {
    const fake = new Uint8Array(40);
    fake.set([0xff, 0xd8, 0xff]);
    await expect(saveImage(new File([fake], "a.jpg"))).rejects.toThrow(/JPG/);
  });
  it("las reemplazadas se borran", async () => {
    const seller = await makeUser("SELLER");
    const input = { title: "Silla de roble", description: "Una silla firme y cómoda", price: "50000", stock: "1", condition: "NEW", categoryId: (await makeCategory()).id };
    const product = await createProduct(seller, input, [await photo()]);
    const [old] = await db.productImage.findMany({ where: { productId: product.id } });
    await updateProduct(seller, product.id, input, [await photo()]);
    expect(existsSync(onDisk(old.url))).toBe(false);
  });
});

describe("límite de registros", () => {
  it("ignora la cabecera del cliente salvo que haya un proxy de confianza", () => {
    expect(registrationLimit("1.1.1.1", false)).toEqual(registrationLimit("2.2.2.2", false));
    expect(registrationLimit("9.9.9.9, 1.1.1.1", true).key).toBe("register:1.1.1.1");
  });
});
