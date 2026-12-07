"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="py-20 text-center">
      <h1 className="text-3xl font-black">Algo salió mal</h1>
      <p className="mt-2 text-muted">No pudimos completar la operación.</p>
      <button onClick={reset} className="btn mt-6">Intentar de nuevo</button>
    </div>
  );
}
