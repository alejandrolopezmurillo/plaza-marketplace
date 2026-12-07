import { redirect } from "next/navigation";
import { ActionForm } from "@/components/ActionForm";
import { formatCOP } from "@/lib/money";
import { checkoutAction } from "@/server/actions";
import { requireActor } from "@/server/auth";
import { getCart } from "@/server/cart";

export const metadata = { title: "Finalizar compra" };

export default async function Checkout() {
  const actor = await requireActor("BUYER", "SELLER");
  const { items, total, blocked } = await getCart(actor);
  if (!items.length || blocked) redirect("/carrito");
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-4 text-2xl font-black">Finalizar compra</h1>
      <ActionForm action={checkoutAction} className="card flex flex-col gap-4">
        <label className="block"><span className="label">Nombre completo</span><input name="fullName" autoComplete="name" defaultValue={actor.name} required className="field" /></label>
        <label className="block"><span className="label">Dirección</span><input name="line" autoComplete="street-address" required className="field" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label><span className="label">Ciudad</span><input name="city" autoComplete="address-level2" required className="field" /></label>
          <label><span className="label">Teléfono</span><input name="phone" type="tel" autoComplete="tel" required className="field" /></label>
        </div>
        <fieldset className="space-y-2">
          <legend className="label">Pago de prueba</legend>
          <label className="flex gap-2"><input type="radio" name="method" value="PRUEBA_TARJETA" defaultChecked />Tarjeta de prueba (no se pide ningún dato)</label>
          <label className="flex gap-2"><input type="radio" name="method" value="PRUEBA_CONTRAENTREGA" />Contra entrega de prueba</label>
        </fieldset>
        <p className="flex justify-between border-t border-ink/10 pt-3 text-xl font-black tabular-nums"><span>Total</span>{formatCOP(total)}</p>
        <input type="hidden" name="total" value={total} />
        <button className="btn w-full">Confirmar compra</button>
      </ActionForm>
    </div>
  );
}
