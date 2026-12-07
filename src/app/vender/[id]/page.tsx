import { notFound } from "next/navigation";
import { ProductForm } from "@/components/ProductForm";
import { requireActor } from "@/server/auth";
import { ForbiddenError } from "@/server/errors";
import { getOwnProduct } from "@/server/seller";

export const metadata = { title: "Editar publicación" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireActor("SELLER");
  // Un producto ajeno responde igual que uno inexistente.
  const product = await getOwnProduct(actor, (await params).id).catch((error) => {
    if (error instanceof ForbiddenError) notFound();
    throw error;
  });
  return <div className="mx-auto max-w-2xl"><h1 className="mb-4 text-2xl font-black">Editar publicación</h1><ProductForm product={product} /></div>;
}
