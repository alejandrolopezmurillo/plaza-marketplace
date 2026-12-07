import "server-only";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "../generated/prisma/client";
import { safeCallback } from "../lib/validation";
import { findActor } from "./authz";
import { loginWithLimit } from "./users";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  pages: { signIn: "/ingresar" },
  // Una contraseña equivocada es normal: no llena el registro de errores.
  logger: { error: (error) => (error as { type?: string }).type !== "CredentialsSignin" && console.error(error) },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      // El límite va aquí porque este punto también se puede llamar sin pasar por el formulario.
      async authorize(credentials) {
        const email = String(credentials?.email ?? "").trim().toLowerCase().slice(0, 120);
        const password = String(credentials?.password ?? "").slice(0, 200);
        return loginWithLimit(email, password);
      },
    }),
  ],
  callbacks: {
    session({ session, token }) {
      session.user.id = token.sub!;
      return session;
    },
  },
});

export const getActor = cache(async () => findActor((await auth())?.user?.id));

/** Para páginas y acciones: sin sesión manda a ingresar; sin el rol, a la portada con aviso. */
export async function requireActor(...roles: Role[]) {
  const actor = await getActor();
  if (!actor) {
    const path = safeCallback((await headers()).get("x-path"));
    redirect(path === "/" ? "/ingresar" : `/ingresar?callbackUrl=${encodeURIComponent(path)}`);
  }
  if (roles.length && !roles.includes(actor.role)) redirect("/?denegado=1");
  return actor;
}
