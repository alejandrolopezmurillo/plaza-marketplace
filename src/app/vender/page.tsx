import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { ProductImage } from "@/components/ProductCard";
import { formatCOP } from "@/lib/money";
import { ownStatusAction } from "@/server/actions";
import { requireActor } from "@/server/auth";
import { listOwnProducts } from "@/server/seller";

export const metadata = { title: "Mis publicaciones" };

export default async function Seller() {
  const products = await listOwnProducts(await requireActor("SELLER"));
  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-black">Mis publicaciones</h1>
        <Link href="/vender/ventas" className="btn-ghost">Ver ventas</Link>
        <Link href="/vender/nuevo" className="btn">Publicar producto</Link>
      </header>
      {!products.length && <p className="card text-center">Todavía no has publicado nada.</p>}
      {products.map((p) => (
        <article key={p.id} className="card flex flex-wrap items-center gap-4">
          <ProductImage url={p.images[0]?.url} alt="" className="w-16 rounded-xl" />
          <div className="min-w-48 flex-1">
            <h2 className="font-bold">{p.title}</h2>
            <p className="text-sm text-muted tabular-nums">{formatCOP(p.price)} · {p.stock} unidades</p>
          </div>
          <span className="badge">{p.pausedByAdmin ? "Pausada por administración" : p.status === "ACTIVE" ? "Activa" : "Pausada"}</span>
          <Link href={`/vender/${p.id}`} className="btn-ghost">Editar</Link>
          {!p.pausedByAdmin && (
            <ActionForm action={ownStatusAction}>
              <input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value={p.status === "ACTIVE" ? "PAUSED" : "ACTIVE"} />
              <button className="btn-ghost">{p.status === "ACTIVE" ? "Pausar" : "Activar"}</button>
            </ActionForm>
          )}
        </article>
      ))}
    </div>
  );
}
