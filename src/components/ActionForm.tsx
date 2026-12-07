"use client";

import { useActionState, type ReactNode } from "react";
import type { FormState } from "@/server/actions";

type Props = { action: (state: FormState, form: FormData) => Promise<FormState>; children: ReactNode; className?: string };

export function ActionForm({ action, children, className }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className={className}>
      <fieldset disabled={pending} className="contents">{children}</fieldset>
      {state.error && <p role="alert" className="mt-2 w-full text-sm font-semibold text-red-700">{state.error}</p>}
      {state.ok && <p role="status" className="mt-2 w-full text-sm font-semibold text-deal">{state.ok}</p>}
    </form>
  );
}
