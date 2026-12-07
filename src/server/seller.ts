import type { ProductStatus } from "../generated/prisma/client";
import { normalize, productSchema } from "../lib/validation";
import { assertActor, assertOwner } from "./authz";
import { db } from "./db";
import { AppError, ForbiddenError } from "./errors";
import { checkImage, deleteImages, MAX_IMAGES, saveImage } from "./uploads";

async function prepare(input: unknown, files: File[]) {
  const data = productSchema.parse(input);
  if (files.length > MAX_IMAGES) throw new AppError(`Máximo ${MAX_IMAGES} fotos por producto.`);
  if (data.compareAtPrice !== undefined && data.compareAtPrice <= data.price) throw new AppError("El precio anterior debe ser mayor que el precio.");
  if (!(await db.category.findUnique({ where: { id: data.categoryId } }))) throw new AppError("Elige una categoría válida.");
  // Todas se validan antes de guardar la primera.
  for (const file of files) await checkImage(file);
  const urls: string[] = [];
  for (const file of files) urls.push(await saveImage(file));
  return {
    data: { ...data, compareAtPrice: data.compareAtPrice ?? null, searchText: normalize(`${data.title} ${data.description}`) },
    images: urls.map((url, position) => ({ url, position })),
  };
}

async function ownProduct(actor: { id: string }, productId: string) {
  const user = await assertActor(actor.id, "SELLER");
  const product = await db.product.findUnique({ where: { id: productId } });
  if (!product) throw new ForbiddenError();
  assertOwner(user, product.sellerId);
  return product;
}

export async function createProduct(actor: { id: string }, input: unknown, files: File[]) {
  const user = await assertActor(actor.id, "SELLER");
  const { data, images } = await prepare(input, files);
  return db.product.create({ data: { ...data, sellerId: user.id, images: { create: images } } });
}

/** Si llegan fotos nuevas, reemplazan a las anteriores. */
export async function updateProduct(actor: { id: string }, productId: string, input: unknown, files: File[]) {
  await ownProduct(actor, productId);
  const { data, images } = await prepare(input, files);
  const old = images.length ? await db.productImage.findMany({ where: { productId } }) : [];
  const product = await db.product.update({ where: { id: productId }, data: { ...data, images: images.length ? { deleteMany: {}, create: images } : undefined } });
  await deleteImages(old.map((image) => image.url));
  return product;
}

export async function setOwnStatus(actor: { id: string }, productId: string, status: ProductStatus) {
  const product = await ownProduct(actor, productId);
  if (product.pausedByAdmin) throw new ForbiddenError("La administración pausó esta publicación.");
  if (status !== "ACTIVE" && status !== "PAUSED") throw new AppError("Estado no válido.");
  await db.product.update({ where: { id: productId }, data: { status } });
}

export async function getOwnProduct(actor: { id: string }, productId: string) {
  await ownProduct(actor, productId);
  return db.product.findUniqueOrThrow({ where: { id: productId }, include: { images: { orderBy: { position: "asc" } } } });
}

export async function listOwnProducts(actor: { id: string }) {
  const user = await assertActor(actor.id, "SELLER");
  return db.product.findMany({ where: { sellerId: user.id }, include: { images: { take: 1, orderBy: { position: "asc" } } }, orderBy: { createdAt: "desc" } });
}

export async function listSales(actor: { id: string }) {
  const user = await assertActor(actor.id, "SELLER");
  return db.orderLine.findMany({ where: { sellerId: user.id }, include: { order: { include: { address: true } } }, orderBy: { order: { createdAt: "desc" } } });
}

export async function advanceLine(actor: { id: string }, lineId: string) {
  const user = await assertActor(actor.id, "SELLER");
  const line = await db.orderLine.findUnique({ where: { id: lineId } });
  if (!line) throw new ForbiddenError();
  assertOwner(user, line.sellerId);
  const next = line.status === "PAID" ? "SHIPPED" : line.status === "SHIPPED" ? "DELIVERED" : null;
  if (!next) throw new AppError("Este envío ya fue entregado.");
  return db.orderLine.update({ where: { id: lineId, status: line.status }, data: { status: next } });
}
