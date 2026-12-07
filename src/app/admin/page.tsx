import { ActionForm } from "@/components/ActionForm";
import { formatDate, LINE_STATUS } from "@/lib/labels";
import { formatCOP } from "@/lib/money";
import { categoryAction, moderateAction, suspendAction } from "@/server/actions";
import { adminOverview, listAudit } from "@/server/admin";
import { requireActor } from "@/server/auth";

export const metadata = { title: "Administración" };

const TABS = { usuarios: "Usuarios", publicaciones: "Publicaciones", ventas: "Ventas", categorias: "Categorías", registro: "Registro" } as const;
const row = "flex flex-wrap items-center gap-3 border-b border-ink/8 py-3 last:border-0";

export default async function Admin({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const actor = await requireActor("ADMIN");
  const { ver = "usuarios" } = await searchParams;
  const tab = Object.hasOwn(TABS, ver) ? (ver as keyof typeof TABS) : "usuarios";
  const [{ users, products, sales, categories }, log] = await Promise.all([adminOverview(actor), listAudit(actor)]);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Administración</h1>
      <nav aria-label="Secciones" className="flex flex-wrap gap-2">
        {Object.entries(TABS).map(([key, label]) => <a key={key} href={`/admin?ver=${key}`} aria-current={key === tab ? "page" : undefined} className={key === tab ? "btn !py-2 text-sm" : "btn-ghost"}>{label}</a>)}
      </nav>
      <section className="card">
        {tab === "usuarios" && users.map((u) => (
          <div key={u.id} className={row}>
            <p className="min-w-52 flex-1"><strong>{u.name}</strong><br /><span className="text-sm text-muted">{u.email}</span></p>
            <span className="badge">{u.role}</span>
            {u.suspended && <span className="badge !bg-red-100 text-red-700">Suspendido</span>}
            {u.id !== actor.id && (
              <ActionForm action={suspendAction}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="value" value={u.suspended ? "0" : "1"} /><button className="btn-ghost">{u.suspended ? "Reactivar" : "Suspender"}</button></ActionForm>
            )}
          </div>
        ))}
        {tab === "publicaciones" && products.map((p) => (
          <div key={p.id} className={row}>
            <p className="min-w-52 flex-1"><strong>{p.title}</strong><br /><span className="text-sm text-muted">{p.seller.name} · {formatCOP(p.price)}</span></p>
            <span className="badge">{p.pausedByAdmin ? "Pausada por administración" : p.status === "ACTIVE" ? "Activa" : "Pausada por el vendedor"}</span>
            <ActionForm action={moderateAction}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="value" value={p.pausedByAdmin ? "0" : "1"} /><button className="btn-ghost">{p.pausedByAdmin ? "Quitar pausa" : "Pausar"}</button></ActionForm>
          </div>
        ))}
        {tab === "ventas" && (sales.length ? sales.map((s) => (
          <div key={s.id} className={row}>
            <p className="min-w-52 flex-1"><strong>{s.title}</strong><br /><span className="text-sm text-muted">{formatDate(s.order.createdAt)} · {s.seller.name} → {s.order.buyer.name}</span></p>
            <span className="tabular-nums">{formatCOP(s.price * s.quantity)}</span>
            <span className="badge">{LINE_STATUS[s.status]}</span>
          </div>
        )) : <p>Sin ventas todavía.</p>)}
        {tab === "categorias" && [...categories, null].map((c) => (
          <ActionForm key={c?.id ?? "nueva"} action={categoryAction} className={row} resetOnOk={!c}>
            {c && <input type="hidden" name="id" value={c.id} />}
            <input name="icon" aria-label="Icono" defaultValue={c?.icon ?? "📦"} required className="field !w-20" />
            <input name="name" aria-label={c ? "Nombre de la categoría" : "Nueva categoría"} placeholder="Nueva categoría" defaultValue={c?.name} required className="field !w-auto flex-1" />
            <button className="btn-ghost">{c ? "Guardar" : "Crear"}</button>
          </ActionForm>
        ))}
        {tab === "registro" && (log.length ? log.map((entry) => (
          <p key={entry.id} className={row}><span className="text-sm text-muted">{formatDate(entry.createdAt)}</span><strong>{entry.action}</strong><span>{entry.target}</span><span className="ml-auto text-sm text-muted">{entry.actor.email}</span></p>
        )) : <p>Sin acciones registradas.</p>)}
      </section>
    </div>
  );
}
