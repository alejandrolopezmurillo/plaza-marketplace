import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/ActionForm";
import { Gallery } from "@/components/Gallery";
import { discount, ProductCard } from "@/components/ProductCard";
import { formatCOP } from "@/lib/money";
import { cartAction } from "@/server/actions";
import { getActor } from "@/server/auth";
import { db } from "@/server/db";
import { cardInclude, getProduct, visibleWhere } from "@/server/products";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, actor] = await Promise.all([getProduct(id), getActor()]);
  if (!product) notFound();
  const related = await db.product.findMany({ where: { ...visibleWhere, categoryId: product.categoryId, id: { not: id } }, include: cardInclude, take: 4 });
  const off = discount(product.price, product.compareAtPrice);

  const buy = () => {
    if (!actor) return <Link href={`/ingresar?callbackUrl=/producto/${id}`} className="btn w-full">Ingresa para comprar</Link>;
    if (actor.role === "ADMIN") return <p className="text-sm text-muted">La cuenta de administración no compra.</p>;
    if (actor.id === product.seller.id) return <Link href={`/vender/${id}`} className="btn w-full">Editar mi publicación</Link>;
    if (product.stock === 0) return <p className="font-bold">Agotado por ahora.</p>;
    return (
      <ActionForm action={cartAction} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="productId" value={id} />
        <input type="hidden" name="mode" value="add" />
        <label className="w-24"><span className="label">Cantidad</span><input name="quantity" type="number" min={1} max={product.stock} defaultValue={1} required className="field" /></label>
        <button className="btn flex-1">Agregar al carrito</button>
      </ActionForm>
    );
  };

  return (
    <div className="space-y-10">
      <nav aria-label="Ruta" className="text-sm text-muted"><Link href="/" className="hover:text-brand">Inicio</Link> / <Link href={`/buscar?categoria=${product.category.slug}`} className="hover:text-brand">{product.category.name}</Link></nav>
      <div className="grid gap-8 md:grid-cols-[1.2fr_1fr]">
        <Gallery images={product.images.map((i) => i.url)} title={product.title} />
        <div className="card h-fit space-y-4">
          <span className="badge">{product.condition === "NEW" ? "Nuevo" : "Usado"}</span>
          <h1 className="text-3xl font-black leading-tight">{product.title}</h1>
          <div className="tabular-nums">
            {off > 0 && <p className="text-muted line-through">{formatCOP(product.compareAtPrice!)}</p>}
            <p className="text-4xl font-black">{formatCOP(product.price)} {off > 0 && <span className="text-base text-deal">{off}% OFF</span>}</p>
          </div>
          <p className="text-sm text-muted">{product.stock} disponibles · Envío simulado</p>
          {buy()}
          <p className="border-t border-ink/10 pt-4 text-sm">Vendido por <strong>{product.seller.name}</strong></p>
        </div>
      </div>
      <section className="card"><h2 className="mb-2 text-xl font-black">Descripción</h2><p className="whitespace-pre-line text-muted">{product.description}</p></section>
      {related.length > 0 && <section><h2 className="mb-4 text-xl font-black">Relacionados</h2><div className="grid-products">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div></section>}
    </div>
  );
}
