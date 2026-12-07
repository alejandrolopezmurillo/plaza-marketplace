import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-3xl font-black">No encontramos esta página</h1>
      <p className="mt-2 text-muted">Puede que la publicación ya no esté disponible.</p>
      <Link href="/" className="btn mt-6">Volver al inicio</Link>
    </div>
  );
}
