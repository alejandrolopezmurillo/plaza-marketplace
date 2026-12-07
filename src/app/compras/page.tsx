import Link from "next/link";
import { ProductImage } from "@/components/ProductCard";
import { formatDate, LINE_STATUS } from "@/lib/labels";
import { formatCOP } from "@/lib/money";
import { requireActor } from "@/server/auth";
import { listOrders } from "@/server/orders";

export const metadata = { title: "Mis compras" };

export default async function Orders({ searchParams }: { searchParams: Promise<{ nueva?: string }> }) {
  const orders = await listOrders(await requireActor("BUYER", "SELLER"));
  const { nueva } = await searchParams;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-black">Mis compras</h1>
      {nueva && <p role="status" className="card border-deal font-bold text-deal">¡Compra confirmada! No se hizo ningún cobro real.</p>}
      {!orders.length && <div className="card text-center">Aún no tienes compras. <Link href="/buscar" className="font-bold text-brand">Explorar</Link></div>}
      {orders.map((order) => (
        <article key={order.id} className="card">
          <header className="flex flex-wrap justify-between gap-2 border-b border-ink/10 pb-3">
            <p className="font-bold">{formatDate(order.createdAt)} · {order.address.city}</p>
            <p className="font-black tabular-nums">{formatCOP(order.total)}</p>
          </header>
          {order.lines.map((line) => (
            <div key={line.id} className="flex items-center gap-3 pt-3">
              <ProductImage url={line.product.images[0]?.url} alt="" className="w-14 rounded-xl" />
              <p className="flex-1 text-sm"><strong>{line.title}</strong><br />{line.quantity} × {formatCOP(line.price)}</p>
              <span className="badge">{LINE_STATUS[line.status]}</span>
            </div>
          ))}
        </article>
      ))}
    </div>
  );
}
