"use server";

import { AuthError } from "next-auth";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { safeCallback } from "../lib/validation";
import * as admin from "./admin";
import { requireActor, signIn, signOut } from "./auth";
import { addToCart, setCartItem } from "./cart";
import { AppError } from "./errors";
import { checkout } from "./orders";
import { hitRateLimit } from "./rate-limit";
import * as seller from "./seller";
import { becomeSeller, registerUser } from "./users";

export type FormState = { error?: string; ok?: string };

const str = (form: FormData, key: string) => String(form.get(key) ?? "");

/** Solo los mensajes pensados para el usuario salen al navegador. */
async function run(task: () => Promise<FormState | void>): Promise<FormState> {
  try {
    return (await task()) ?? {};
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ZodError) return { error: error.issues[0].message };
    if (error instanceof AppError) return { error: error.message };
    console.error(error);
    return { error: "Algo salió mal. Inténtalo de nuevo." };
  }
}

async function login(form: FormData) {
  try {
    await signIn("credentials", { email: str(form, "email"), password: str(form, "password"), redirectTo: safeCallback(str(form, "callbackUrl")) });
  } catch (error) {
    if (error instanceof AuthError) throw new AppError("Correo o contraseña incorrectos, o demasiados intentos. Espera 15 minutos si insistes.");
    throw error;
  }
}

export async function loginAction(_: FormState, form: FormData) {
  return run(() => login(form));
}

export async function registerAction(_: FormState, form: FormData) {
  return run(async () => {
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";
    if (await hitRateLimit(`register:${ip}`, 10, 60 * 60_000)) throw new AppError("Demasiados registros. Inténtalo más tarde.");
    await registerUser({ name: str(form, "name"), email: str(form, "email"), password: str(form, "password") });
    await login(form);
  });
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}

export async function becomeSellerAction() {
  await becomeSeller(await requireActor("BUYER"));
  revalidatePath("/", "layout");
  redirect("/vender");
}

export async function cartAction(_: FormState, form: FormData) {
  return run(async () => {
    const actor = await requireActor();
    const change = str(form, "mode") === "add" ? addToCart : setCartItem;
    await change(actor, str(form, "productId"), Number(str(form, "quantity") || NaN));
    revalidatePath("/", "layout");
    return { ok: "Carrito actualizado." };
  });
}

export async function checkoutAction(_: FormState, form: FormData) {
  return run(async () => {
    const actor = await requireActor();
    try {
      await checkout(actor, Object.fromEntries(form), str(form, "method"), Number(str(form, "total") || NaN));
    } catch (error) {
      revalidatePath("/comprar");
      throw error;
    }
    revalidatePath("/", "layout");
    redirect("/compras?nueva=1");
  });
}

export async function productAction(_: FormState, form: FormData) {
  return run(async () => {
    const actor = await requireActor("SELLER");
    const files = form.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
    const id = str(form, "id");
    if (id) await seller.updateProduct(actor, id, Object.fromEntries(form), files);
    else await seller.createProduct(actor, Object.fromEntries(form), files);
    revalidatePath("/", "layout");
    redirect("/vender");
  });
}

export async function ownStatusAction(_: FormState, form: FormData) {
  return run(async () => {
    await seller.setOwnStatus(await requireActor("SELLER"), str(form, "id"), str(form, "status") as "ACTIVE" | "PAUSED");
    revalidatePath("/", "layout");
  });
}

export async function advanceAction(_: FormState, form: FormData) {
  return run(async () => {
    await seller.advanceLine(await requireActor("SELLER"), str(form, "id"));
    revalidatePath("/vender/ventas");
  });
}

export async function suspendAction(_: FormState, form: FormData) {
  return run(async () => {
    await admin.setSuspended(await requireActor("ADMIN"), str(form, "id"), str(form, "value") === "1");
    revalidatePath("/", "layout");
  });
}

export async function moderateAction(_: FormState, form: FormData) {
  return run(async () => {
    await admin.setProductPaused(await requireActor("ADMIN"), str(form, "id"), str(form, "value") === "1");
    revalidatePath("/", "layout");
  });
}

export async function categoryAction(_: FormState, form: FormData) {
  return run(async () => {
    await admin.saveCategory(await requireActor("ADMIN"), { id: str(form, "id") || undefined, name: str(form, "name"), icon: str(form, "icon") });
    revalidatePath("/", "layout");
    return { ok: "Categoría guardada." };
  });
}
