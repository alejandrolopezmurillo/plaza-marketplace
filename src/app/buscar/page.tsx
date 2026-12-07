import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { db } from "@/server/db";
import { parseSearchParams, searchProducts, SORTS } from "@/server/products";

export const metadata: Metadata = { title: "Buscar" };

export default async function Search({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = parseSearchParams(await searchParams);
  const [{ items, total, page, pages }, categories] = await Promise.all([searchProducts(query), db.category.findMany({ orderBy: { name: "asc" } })]);
  const pageHref = (n: number) => {
    const params = new URLSearchParams();
    const entries = { q: query.q, categoria: query.category, condicion: query.condition, min: query.min, max: query.max, ofertas: query.offers ? 1 : undefined, orden: query.sort, page: n };
    for (const [key, value] of Object.entries(entries)) if (value !== undefined && value !== "") params.set(key, String(value));
    return `/buscar?${params}`;
  };
  return (
    <div className="grid gap-6 md:grid-cols-[15rem_1fr]">
      <aside>
        <input id="ver-filtros" type="checkbox" className="peer sr-only md:hidden" />
        <label htmlFor="ver-filtros" className="btn-ghost w-full cursor-pointer peer-focus-visible:outline-2 md:hidden">Mostrar u ocultar filtros</label>
        {/* La key reinicia los campos al cambiar de búsqueda. */}
        <form key={pageHref(1)} className="card mt-3 hidden space-y-4 peer-checked:block md:mt-0 md:block">
          <h2 className="font-black">Filtros</h2>
          <label className="block"><span className="label">Buscar</span><input name="q" defaultValue={query.q} className="field" /></label>
          <label className="block"><span className="label">Categoría</span>
            <select name="categoria" defaultValue={query.category ?? ""} className="field"><option value="">Todas</option>{categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select>
          </label>
          <label className="block"><span className="label">Condición</span>
            <select name="condicion" defaultValue={query.condition ?? ""} className="field"><option value="">Cualquiera</option><option value="NEW">Nuevo</option><option value="USED">Usado</option></select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label><span className="label">Mínimo</span><input name="min" type="number" min={0} defaultValue={query.min} className="field" /></label>
            <label><span className="label">Máximo</span><input name="max" type="number" min={0} defaultValue={query.max} className="field" /></label>
          </div>
          <label className="block"><span className="label">Ordenar por</span>
            <select name="orden" defaultValue={query.sort} className="field">{Object.entries(SORTS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="ofertas" value="1" defaultChecked={query.offers} />Solo ofertas</label>
          <button className="btn w-full">Aplicar</button>
        </form>
      </aside>
      <section>
        <h1 className="text-2xl font-black">{query.q ? `Resultados para “${query.q}”` : "Productos"}</h1>
        <p className="mb-4 text-sm text-muted">{total} {total === 1 ? "producto" : "productos"}</p>
        {items.length === 0 ? (
          <div className="card text-center"><p className="font-bold">No hay productos con esos filtros.</p><Link href="/buscar" className="btn-ghost mt-3">Quitar filtros</Link></div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        )}
        {pages > 1 && (
          <nav aria-label="Páginas" className="mt-8 flex items-center justify-center gap-3">
            {page > 1 && <Link href={pageHref(page - 1)} className="btn-ghost">Anterior</Link>}
            <span className="text-sm font-semibold">Página {page} de {pages}</span>
            {page < pages && <Link href={pageHref(page + 1)} className="btn-ghost">Siguiente</Link>}
          </nav>
        )}
      </section>
    </div>
  );
}
