import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { db } from "@/server/db";
import { cardInclude, visibleWhere } from "@/server/products";

export default async function Home({ searchParams }: { searchParams: Promise<{ denegado?: string }> }) {
  const { denegado } = await searchParams;
  const [categories, featured, offers] = await Promise.all([
    db.category.findMany({ orderBy: { name: "asc" } }),
    db.product.findMany({ where: { ...visibleWhere, featured: true }, include: cardInclude, take: 8 }),
    db.product.findMany({ where: { ...visibleWhere, compareAtPrice: { not: null } }, include: cardInclude, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  return (
    <div className="space-y-12">
      {denegado && <p role="alert" className="card border-red-200 font-semibold text-red-700">Tu cuenta no tiene acceso a esa sección.</p>}
      <section className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-12 text-white sm:px-12 sm:py-16">
        <div aria-hidden className="absolute -right-16 -top-24 size-96 rounded-full bg-brand blur-2xl" />
        <div aria-hidden className="absolute -bottom-32 right-40 size-72 rounded-full bg-accent/60 blur-3xl" />
        <div className="relative max-w-xl">
          <p className="text-sm font-bold text-accent">Ofertas de la semana</p>
          <h1 className="mt-2 text-4xl font-black leading-[1.05] sm:text-6xl">Todo lo que buscas, en una sola plaza.</h1>
          <p className="mt-4 text-white/80">Tecnología, hogar, moda y deportes de vendedores independientes.</p>
          <Link href="/buscar?ofertas=1" className="mt-7 inline-block rounded-full bg-accent px-6 py-3 font-extrabold text-ink transition hover:scale-105">Ver ofertas</Link>
        </div>
      </section>
      <section aria-label="Categorías" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {categories.map((c) => (
          <Link key={c.id} href={`/buscar?categoria=${c.slug}`} className="card flex items-center gap-3 font-bold transition hover:-translate-y-0.5 hover:border-brand">
            <span aria-hidden className="text-3xl">{c.icon}</span>{c.name}
          </Link>
        ))}
      </section>
      {[{ title: "Destacados", items: featured, href: "/buscar" }, { title: "En oferta", items: offers, href: "/buscar?ofertas=1" }].map((s) => (
        <section key={s.title}>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-2xl font-black">{s.title}</h2>
            <Link href={s.href} className="text-sm font-bold text-brand">Ver todo</Link>
          </div>
          <div className="grid-products">{s.items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      ))}
    </div>
  );
}
