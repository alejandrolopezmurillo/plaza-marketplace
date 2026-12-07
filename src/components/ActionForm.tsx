"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { FormState } from "@/server/actions";

type Props = { action: (state: FormState, form: FormData) => Promise<FormState>; children: ReactNode; className?: string; resetOnOk?: boolean };

// Deben coincidir con los límites de src/server/uploads.ts, que es quien manda.
function fileProblem(form: HTMLFormElement) {
  for (const input of form.querySelectorAll<HTMLInputElement>("input[type=file]")) {
    const files = Array.from(input.files ?? []);
    if (files.length > 5) return "Máximo 5 fotos por producto.";
    if (files.some((file) => file.size > 2 * 1024 * 1024)) return "Cada foto debe pesar máximo 2 MB.";
  }
}

export function ActionForm({ action, children, className, resetOnOk }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const [problem, setProblem] = useState<string>();
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnOk && state.ok) ref.current?.reset();
  }, [state, resetOnOk]);

  // Se envía a mano porque React vacía los formularios con `action` incluso cuando hay un error.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const issue = fileProblem(event.currentTarget);
    setProblem(issue);
    if (issue) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  }

  const error = problem ?? state.error;
  return (
    <form ref={ref} action={formAction} onSubmit={submit} className={className}>
      <fieldset disabled={pending} className="contents">{children}</fieldset>
      {error && <p role="alert" className="mt-2 w-full text-sm font-semibold text-red-700">{error}</p>}
      {state.ok && !problem && <p role="status" className="mt-2 w-full text-sm font-semibold text-deal">{state.ok}</p>}
    </form>
  );
}
