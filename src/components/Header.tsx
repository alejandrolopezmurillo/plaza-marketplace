import Link from "next/link";
import { logoutAction } from "@/server/actions";
import { getActor } from "@/server/auth";
import { db } from "@/server/db";
import { visibleWhere } from "@/server/products";

export async function Header() {
  const actor = await getActor();
  const [categories, count] = await Promise.all([
    db.category.findMany({ orderBy: { name: "asc" } }),
    actor && actor.role !== "ADMIN" ? db.cartItem.aggregate({ where: { userId: actor.id, product: visibleWhere }, _sum: { quantity: true } }) : null,
  ]);
  const link = "rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-white/15";
  return (
    <header className="sticky top-0 z-20 bg-brand text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/" className="text-2xl font-black tracking-tight">plaza<span className="text-accent">.</span></Link>
        <form action="/buscar" role="search" className="order-last flex w-full rounded-full bg-white p-1 sm:order-none sm:w-auto sm:flex-1">
          <input name="q" aria-label="Buscar productos" placeholder="Busca productos, marcas y más" maxLength={80} className="min-w-0 flex-1 rounded-full px-4 text-ink" />
          <button className="rounded-full bg-accent px-4 py-1.5 text-sm font-bold text-ink">Buscar</button>
        </form>
        <nav aria-label="Cuenta" className="ml-auto flex flex-wrap items-center gap-1">
          {actor ? (
            <>
              <Link href="/cuenta" className={link}>{actor.role === "ADMIN" ? "Mi cuenta" : actor.name.split(" ")[0]}</Link>
              {actor.role === "ADMIN" ? (
                <Link href="/admin" className={link}>Administración</Link>
              ) : (
                <>
                  {actor.role === "SELLER" && <Link href="/vender" className={link}>Vender</Link>}
                  <Link href="/compras" className={link}>Compras</Link>
                  <Link href="/carrito" className={link}>Carrito <span className="rounded-full bg-accent px-1.5 text-xs text-ink">{count?._sum.quantity ?? 0}</span></Link>
                </>
              )}
              <form action={logoutAction}><button className={link}>Salir</button></form>
            </>
          ) : (
            <>
              <Link href="/ingresar" className={link}>Ingresar</Link>
              <Link href="/registro" className={`${link} bg-white/15`}>Crear cuenta</Link>
            </>
          )}
        </nav>
      </div>
      <nav aria-label="Categorías" className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none]">
        {categories.map((c) => <Link key={c.id} href={`/buscar?categoria=${c.slug}`} className={`${link} whitespace-nowrap`}>{c.name}</Link>)}
        <Link href="/buscar?ofertas=1" className={`${link} whitespace-nowrap text-accent`}>Ofertas</Link>
      </nav>
    </header>
  );
}
