import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { AppError } from "./errors";

export const MAX_BYTES = 2 * 1024 * 1024;
export const MAX_IMAGES = 5;
export const uploadDir = () => path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.UPLOAD_DIR ?? "uploads");

/** El tipo sale del contenido, no del nombre ni del Content-Type que mande el cliente. */
function detect(bytes: Buffer): "jpg" | "png" | "webp" | null {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpg";
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

/** Valida y vuelve a codificar: la copia que se guarda no lleva EXIF ni ubicación. */
export async function checkImage(file: File) {
  if (file.size > MAX_BYTES) throw new AppError("Cada foto debe pesar máximo 2 MB.");
  const original = Buffer.from(await file.arrayBuffer());
  const invalid = new AppError("Solo se aceptan fotos JPG, PNG o WebP.");
  const ext = detect(original);
  if (!ext) throw invalid;
  try {
    // rotate() aplica la orientación antes de que se pierdan los metadatos.
    const bytes = await sharp(original, { limitInputPixels: 40_000_000 }).rotate().toFormat(ext === "jpg" ? "jpeg" : ext).toBuffer();
    return { bytes, ext };
  } catch {
    throw invalid;
  }
}

export async function saveImage(file: File): Promise<string> {
  const { bytes, ext } = await checkImage(file);
  const name = `${randomUUID()}.${ext}`;
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ uploadDir(), name), bytes);
  return `/fotos/${name}`;
}

/** Borra fotos subidas; las ilustraciones de ejemplo no se tocan. */
export async function deleteImages(urls: string[]) {
  for (const url of urls.filter((u) => u.startsWith("/fotos/"))) {
    await unlink(path.join(/*turbopackIgnore: true*/ uploadDir(), path.basename(url))).catch((error) => {
      if (error.code !== "ENOENT") console.error(error);
    });
  }
}
