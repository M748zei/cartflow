"use client";

import { useFormState, useFormStatus } from "react-dom";
import { Target } from "lucide-react";
import {
  savePersonaAction,
  type SettingsActionState,
} from "@/app/(dashboard)/parametres/actions";

const initialState: SettingsActionState = { ok: false, message: "" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary gap-2">
      {pending ? "Enregistrement…" : "Enregistrer l'audience cible"}
    </button>
  );
}

export function PersonaForm({ initialPersona }: { initialPersona: string }) {
  const [state, formAction] = useFormState(savePersonaAction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      <div className="flex items-center gap-2">
        <Target className="h-4 w-4 text-emerald" />
        <h3 className="text-sm font-semibold">Audience cible (Persona)</h3>
      </div>
      <p className="text-xs text-gray-500">
        Décrivez votre client idéal. L&apos;IA personnalisera tous les contenus
        et audits en fonction de cette audience.
      </p>
      <textarea
        name="persona"
        defaultValue={initialPersona}
        rows={4}
        placeholder="Ex : Entrepreneurs débutants au Sénégal, 25-40 ans, qui veulent lancer une activité en ligne avec un petit budget, paient via Wave / Orange Money."
        className="input-field resize-y text-sm"
      />
      <div className="flex items-center justify-between gap-3">
        <SubmitButton />
        {state.message && (
          <span
            className={`text-sm ${
              state.ok ? "text-emerald" : "text-red-400"
            }`}
          >
            {state.message}
          </span>
        )}
      </div>
    </form>
  );
}
