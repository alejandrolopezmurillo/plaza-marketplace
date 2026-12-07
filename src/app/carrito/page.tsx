import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { ProductImage } from "@/components/ProductCard";
import { formatCOP } from "@/lib/money";
import { cartAction } from "@/server/actions";
import { requireActor } from "@/server/auth";
import { getCart } from "@/server/cart";

export const metadata = { title: "Carrito" };

export default async function Cart() {
  const { items, total, blocked } = await getCart(await requireActor("BUYER", "SELLER"));
  if (!items.length) return <div className="card text-center"><h1 className="text-2xl font-black">Tu carrito está vacío</h1><Link href="/buscar" className="btn mt-4">Explorar productos</Link></div>;
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_18rem]">
      <section className="space-y-3">
        <h1 className="text-2xl font-black">Carrito</h1>
        {items.map(({ product, quantity, problem }) => (
            <article key={product.id} className="card flex flex-wrap items-center gap-4">
              <ProductImage url={product.images[0]?.url} alt="" className="w-20 rounded-xl" />
              <div className="min-w-40 flex-1">
                <h2 className="font-bold">{product.title}</h2>
                <p className="tabular-nums">{formatCOP(product.price)}</p>
                {problem && <p className="text-sm font-semibold text-red-700">{problem}</p>}
              </div>
              <ActionForm action={cartAction} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="productId" value={product.id} />
                <input key={quantity} aria-label={`Cantidad de ${product.title}`} name="quantity" type="number" min={1} required defaultValue={quantity} className="field !w-20" />
                <button className="btn-ghost">Actualizar</button>
              </ActionForm>
              <ActionForm action={cartAction}>
                <input type="hidden" name="productId" value={product.id} /><input type="hidden" name="quantity" value="0" />
                <button className="btn-ghost">Quitar</button>
              </ActionForm>
            </article>
        ))}
      </section>
      <aside className="card h-fit">
        <h2 className="font-black">Resumen</h2>
        <p className="my-3 flex justify-between text-xl font-black tabular-nums"><span>Total</span>{formatCOP(total)}</p>
        {blocked ? (
          <p className="text-sm font-semibold text-red-700">Revisa los productos marcados para continuar. El total no los incluye.</p>
        ) : (
          <Link href="/comprar" className="btn w-full">Continuar compra</Link>
        )}
      </aside>
    </div>
  );
}
