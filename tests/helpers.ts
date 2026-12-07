import { db } from "@/server/db";
import type { Role } from "@/generated/prisma/client";

let n = 0;
export const uid = () => `${Date.now()}-${++n}`;

export const makeUser = (role: Role = "BUYER", suspended = false) =>
  db.user.create({ data: { email: `${uid()}@t.test`, name: "Prueba", passwordHash: "x", role, suspended } });

export const makeCategory = () => db.category.create({ data: { slug: uid(), name: "Cat" } });

export async function makeProduct(sellerId: string, over: { price?: number; stock?: number; title?: string; status?: "ACTIVE" | "PAUSED" } = {}) {
  const category = await makeCategory();
  const title = over.title ?? `Producto ${uid()}`;
  return db.product.create({
    data: { title, searchText: title.toLowerCase(), description: "Descripción de prueba", price: over.price ?? 1000, stock: over.stock ?? 5, status: over.status, sellerId, categoryId: category.id },
  });
}

export const address = { fullName: "Ana Prueba", line: "Calle 1 # 2-3", city: "Bogotá", phone: "3001234567" };
