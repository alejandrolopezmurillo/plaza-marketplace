import Link from "next/link";
import { loginAction, registerAction } from "@/server/actions";
import { ActionForm } from "./ActionForm";

export function AuthForm({ mode, callbackUrl }: { mode: "login" | "register"; callbackUrl?: string }) {
  const register = mode === "register";
  return (
    <div className="card mx-auto max-w-md">
      <h1 className="mb-5 text-2xl font-black">{register ? "Crea tu cuenta" : "Ingresa a tu cuenta"}</h1>
      <ActionForm action={register ? registerAction : loginAction} className="flex flex-col gap-4">
        {callbackUrl && <input type="hidden" name="callbackUrl" value={callbackUrl} />}
        {register && <label className="block"><span className="label">Nombre</span><input name="name" autoComplete="name" required minLength={2} maxLength={60} className="field" /></label>}
        <label className="block"><span className="label">Correo</span><input name="email" type="email" autoComplete="email" required className="field" /></label>
        <label className="block"><span className="label">Contraseña</span><input name="password" type="password" autoComplete={register ? "new-password" : "current-password"} required minLength={register ? 10 : 1} className="field" />
          {register && <span className="mt-1 block text-xs text-muted">Mínimo 10 caracteres.</span>}
        </label>
        <button className="btn w-full">{register ? "Crear cuenta" : "Ingresar"}</button>
      </ActionForm>
      <p className="mt-4 text-center text-sm">{register ? <Link href="/ingresar" className="font-bold text-brand">Ya tengo cuenta</Link> : <Link href="/registro" className="font-bold text-brand">Crear una cuenta</Link>}</p>
    </div>
  );
}
