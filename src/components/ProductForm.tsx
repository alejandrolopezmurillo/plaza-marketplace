import { productAction } from "@/server/actions";
import { db } from "@/server/db";
import { ActionForm } from "./ActionForm";

type Product = { id: string; title: string; description: string; price: number; compareAtPrice: number | null; stock: number; condition: string; categoryId: string };

export async function ProductForm({ product }: { product?: Product }) {
  const categories = await db.category.findMany({ orderBy: { name: "asc" } });
  return (
    <ActionForm action={productAction} className="card flex flex-col gap-4">
      {product && <input type="hidden" name="id" value={product.id} />}
      <label className="block"><span className="label">Título</span><input name="title" required minLength={4} maxLength={90} defaultValue={product?.title} className="field" /></label>
      <label className="block"><span className="label">Descripción</span><textarea name="description" required minLength={10} maxLength={2000} rows={4} defaultValue={product?.description} className="field" /></label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label><span className="label">Precio (COP)</span><input name="price" type="number" required min={100} defaultValue={product?.price} className="field" /></label>
        <label><span className="label">Precio anterior</span><input name="compareAtPrice" type="number" min={100} defaultValue={product?.compareAtPrice ?? ""} placeholder="Opcional" className="field" /></label>
        <label><span className="label">Existencias</span><input name="stock" type="number" required min={0} defaultValue={product?.stock ?? 1} className="field" /></label>
        <label><span className="label">Condición</span><select name="condition" defaultValue={product?.condition ?? "NEW"} className="field"><option value="NEW">Nuevo</option><option value="USED">Usado</option></select></label>
        <label className="sm:col-span-2"><span className="label">Categoría</span><select name="categoryId" required defaultValue={product?.categoryId} className="field">{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      </div>
      <label className="block"><span className="label">Fotos</span><input name="images" type="file" multiple accept="image/jpeg,image/png,image/webp" className="field" />
        <span className="mt-1 block text-xs text-muted">Hasta 5, máximo 2 MB cada una.{product && " Si subes fotos nuevas, reemplazan a las actuales."}</span>
      </label>
      <button className="btn">{product ? "Guardar cambios" : "Publicar"}</button>
    </ActionForm>
  );
}
