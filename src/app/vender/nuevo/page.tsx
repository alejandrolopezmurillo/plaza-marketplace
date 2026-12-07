import { ProductForm } from "@/components/ProductForm";
import { requireActor } from "@/server/auth";

export const metadata = { title: "Publicar" };

export default async function NewProduct() {
  await requireActor("SELLER");
  return <div className="mx-auto max-w-2xl"><h1 className="mb-4 text-2xl font-black">Publicar producto</h1><ProductForm /></div>;
}
