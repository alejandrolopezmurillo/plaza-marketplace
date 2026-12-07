import type { Prisma } from "../generated/prisma/client";
import { normalize } from "../lib/validation";
import { db } from "./db";

export const PAGE_SIZE = 24;
export const SORTS = { recientes: "Más recientes", "precio-asc": "Menor precio", "precio-desc": "Mayor precio" } as const;
export type Sort = keyof typeof SORTS;
export type SearchQuery = { q: string; category?: string; condition?: "NEW" | "USED"; min?: number; max?: number; offers: boolean; sort: Sort; page: number };

type Raw = Record<string, string | string[] | undefined>;

export function parseSearchParams(raw: Raw): SearchQuery {
  const one = (key: string) => (Array.isArray(raw[key]) ? raw[key][0] : (raw[key] as string | undefined));
  const int = (key: string, max: number) => {
    const n = Number(one(key) || NaN);
    return Number.isInteger(n) && n >= 0 && n <= max ? n : undefined;
  };
  const condition = one("condicion");
  const sort = one("orden") ?? "";
  return {
    q: (one("q") ?? "").trim().slice(0, 80),
    category: one("categoria") || undefined,
    condition: condition === "NEW" || condition === "USED" ? condition : undefined,
    min: int("min", 1_000_000_000),
    max: int("max", 1_000_000_000),
    offers: one("ofertas") === "1",
    sort: Object.hasOwn(SORTS, sort) ? (sort as Sort) : "recientes",
    page: int("page", 10_000) || 1,
  };
}

export const visibleWhere = { status: "ACTIVE", pausedByAdmin: false, seller: { suspended: false } } satisfies Prisma.ProductWhereInput;
export const cardInclude = { images: { orderBy: { position: "asc" }, take: 1 } } satisfies Prisma.ProductInclude;

export async function searchProducts(query: SearchQuery) {
  const words = normalize(query.q).split(/\s+/).filter(Boolean);
  const where: Prisma.ProductWhereInput = {
    ...visibleWhere,
    AND: words.map((word) => ({ searchText: { contains: word } })),
    category: query.category ? { slug: query.category } : undefined,
    condition: query.condition,
    price: { gte: query.min, lte: query.max },
    compareAtPrice: query.offers ? { not: null } : undefined,
  };
  const orderBy: Prisma.ProductOrderByWithRelationInput =
    query.sort === "precio-asc" ? { price: "asc" } : query.sort === "precio-desc" ? { price: "desc" } : { createdAt: "desc" };
  const total = await db.product.count({ where });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(query.page, pages);
  const items = await db.product.findMany({ where, orderBy: [orderBy, { id: "asc" }], include: cardInclude, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE });
  return { items, total, page, pages };
}

export const getProduct = (id: string) =>
  db.product.findFirst({
    where: { id, ...visibleWhere },
    include: { images: { orderBy: { position: "asc" } }, category: true, seller: { select: { id: true, name: true, createdAt: true } } },
  });
