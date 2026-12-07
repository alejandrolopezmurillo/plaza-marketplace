import { z } from "zod";

export const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

export function safeCallback(url?: string | null): string {
  if (!url || !url.startsWith("/") || url.startsWith("//") || /[\\\u0000-\u001f]/.test(url)) return "/";
  return url;
}

const text = (min: number, max: number, label: string) =>
  z.string().trim().min(min, `${label}: mínimo ${min} caracteres.`).max(max, `${label}: máximo ${max} caracteres.`);

const integer = (min: number, max: number, label: string) =>
  z.coerce.number({ error: `${label} no es válido.` }).int(`${label} debe ser un número entero.`).min(min, `${label} es demasiado bajo.`).max(max, `${label} es demasiado alto.`);

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Escribe un correo válido.").max(120));

export const registerSchema = z.object({
  name: text(2, 60, "Nombre"),
  email: emailSchema,
  // bcrypt solo usa los primeros 72 bytes
  password: z.string().min(10, "La contraseña debe tener al menos 10 caracteres.").refine((v) => Buffer.byteLength(v) <= 72, "La contraseña es demasiado larga."),
});

export const productSchema = z.object({
  title: text(4, 90, "Título"),
  description: text(10, 2000, "Descripción"),
  price: integer(100, 500_000_000, "El precio"),
  compareAtPrice: z.preprocess((v) => (v === "" || v == null ? undefined : v), integer(100, 500_000_000, "El precio anterior").optional()),
  stock: integer(0, 10_000, "Las existencias"),
  condition: z.enum(["NEW", "USED"]),
  categoryId: z.string().min(1, "Elige una categoría."),
});

export const addressSchema = z.object({
  fullName: text(3, 80, "Nombre completo"),
  line: text(5, 120, "Dirección"),
  city: text(2, 60, "Ciudad"),
  phone: z.string().trim().regex(/^\+?[0-9 ]{7,15}$/, "Escribe un teléfono válido."),
});

export const methodSchema = z.enum(["PRUEBA_TARJETA", "PRUEBA_CONTRAENTREGA"]);
export const quantitySchema = integer(0, 10_000, "La cantidad");
export const categorySchema = z.object({ id: z.string().optional(), name: text(2, 40, "Nombre"), icon: text(1, 8, "Icono") });
