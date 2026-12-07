import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { formatDate, LINE_STATUS } from "@/lib/labels";
import { formatCOP } from "@/lib/money";
import { advanceAction } from "@/server/actions";
import { requireActor } from "@/server/auth";
import { listSales } from "@/server/seller";

export const metadata = { title: "Ventas" };

export default async function Sales() {
  const sales = await listSales(await requireActor("SELLER"));
  const total = sales.reduce((sum, s) => sum + s.price * s.quantity, 0);
  return (
    <div className="space-y-3">
      <Link href="/vender" className="text-sm font-bold text-brand">← Mis publicaciones</Link>
      <h1 className="text-2xl font-black">Ventas</h1>
      <p className="card text-lg">Total vendido: <strong className="tabular-nums">{formatCOP(total)}</strong></p>
      {!sales.length && <p className="card text-center">Aún no tienes ventas.</p>}
      {sales.map((s) => (
        <article key={s.id} className="card flex flex-wrap items-center gap-4">
          <div className="min-w-56 flex-1">
            <h2 className="font-bold">{s.title}</h2>
            <p className="text-sm text-muted">{formatDate(s.order.createdAt)} · {s.quantity} × {formatCOP(s.price)}</p>
            <p className="text-sm">{s.order.address.fullName}, {s.order.address.line}, {s.order.address.city} · {s.order.address.phone}</p>
          </div>
          <span className="badge">{LINE_STATUS[s.status]}</span>
          {s.status !== "DELIVERED" && (
            <ActionForm action={advanceAction}>
              <input type="hidden" name="id" value={s.id} />
              <button className="btn-ghost">{s.status === "PAID" ? "Marcar enviado" : "Marcar entregado"}</button>
            </ActionForm>
          )}
        </article>
      ))}
    </div>
  );
}
