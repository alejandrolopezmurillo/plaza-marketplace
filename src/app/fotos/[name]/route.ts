import { readFile } from "node:fs/promises";
import path from "node:path";
import { uploadDir } from "@/server/uploads";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const match = /^[a-f0-9-]{36}\.(jpg|png|webp)$/.exec(name);
  if (!match) return new Response(null, { status: 404 });
  try {
    const bytes = await readFile(path.join(uploadDir(), name));
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": TYPES[match[1]], "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch {
    return new Response(null, { status: 404 });
  }
}
