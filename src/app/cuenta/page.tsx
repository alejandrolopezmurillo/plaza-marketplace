import { becomeSellerAction } from "@/server/actions";
import { requireActor } from "@/server/auth";

export const metadata = { title: "Mi cuenta" };
const ROLES = { BUYER: "Comprador", SELLER: "Vendedor", ADMIN: "Administración" };

export default async function Account() {
  const actor = await requireActor();
  return (
    <div className="card mx-auto max-w-md space-y-3">
      <h1 className="text-2xl font-black">Mi cuenta</h1>
      <p><strong>{actor.name}</strong><br /><span className="text-muted">{actor.email}</span></p>
      <p><span className="badge">{ROLES[actor.role]}</span></p>
      {actor.role === "BUYER" && (
        <form action={becomeSellerAction} className="border-t border-ink/10 pt-4">
          <p className="mb-3 text-sm text-muted">Activa tu perfil de vendedor para publicar productos.</p>
          <button className="btn">Quiero vender</button>
        </form>
      )}
    </div>
  );
}
