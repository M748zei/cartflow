"use client";

import { useFormState, useFormStatus } from "react-dom";
import { useState } from "react";
import { Check, Copy, KeyRound, Loader2, Lock, Save } from "lucide-react";
import {
  saveSettingsAction,
  generateKeyAction,
  type SettingsActionState,
} from "@/app/(dashboard)/parametres/actions";

const initialState: SettingsActionState = { ok: false, message: "" };

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary">
      {pending ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <Save className="mr-2 h-4 w-4" />
      )}
      Enregistrer
    </button>
  );
}

function GenerateKeyButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-ghost">
      {pending ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <KeyRound className="mr-2 h-4 w-4" />
      )}
      Générer une clé
    </button>
  );
}

export function SettingsForm({
  initialStoreUrl,
  initialApiKey,
  webhookUrl,
}: {
  initialStoreUrl: string;
  initialApiKey: string;
  webhookUrl: string;
}) {
  const [saveState, saveAction] = useFormState(saveSettingsAction, initialState);
  const [keyState, keyAction] = useFormState(generateKeyAction, initialState);
  const [copied, setCopied] = useState<string | null>(null);

  const status = keyState.message ? keyState : saveState;

  async function copy(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      /* clipboard indisponible */
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <label className="text-sm text-gray-500">URL boutique Chariow</label>
        <div className="mt-2 flex items-center gap-2 rounded-lg border border-border-subtle bg-abyss/40 px-3 py-2.5">
          <Lock className="h-4 w-4 shrink-0 text-gray-500" />
          <span className="flex-1 truncate font-mono text-xs text-gray-300">
            {initialStoreUrl || "Aucune boutique liée"}
          </span>
        </div>
        <p className="mt-1.5 text-xs text-gray-600">
          Boutique verrouillée — liée définitivement lors de la création du
          compte pour des raisons de sécurité.
        </p>
      </div>

      <form action={saveAction} className="space-y-5">
        <div>
          <label
            htmlFor="chariowApiKey"
            className="text-sm text-gray-500"
          >
            Clé API Chariow (webhooks)
          </label>
          <input
            id="chariowApiKey"
            name="chariowApiKey"
            type="text"
            defaultValue={initialApiKey}
            placeholder="cf_xxxxxxxxxxxx"
            className="input-field mt-2 font-mono text-xs"
          />
          <p className="mt-1.5 text-xs text-gray-600">
            Cette clé identifie votre compte lors de la réception des ventes
            Chariow.
          </p>
        </div>

        <SaveButton />
      </form>

      <form action={keyAction}>
        <GenerateKeyButton />
      </form>

      <div className="rounded-lg border border-border-subtle bg-abyss/40 p-4">
        <label className="text-sm text-gray-500">
          URL Webhook (à coller dans Chariow)
        </label>
        <div className="mt-2 flex items-center gap-2">
          <code className="flex-1 overflow-x-auto whitespace-nowrap rounded-md bg-panel px-3 py-2 font-mono text-xs text-gray-300">
            {webhookUrl}
          </code>
          <button
            type="button"
            onClick={() => copy(webhookUrl, "webhook")}
            className="btn-ghost shrink-0"
            aria-label="Copier l'URL du webhook"
          >
            {copied === "webhook" ? (
              <Check className="h-4 w-4 text-emerald" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {status.message && (
        <p
          className={`rounded-lg border px-4 py-3 text-sm ${
            status.ok
              ? "border-emerald/30 bg-emerald/10 text-emerald"
              : "border-red-500/30 bg-red-500/10 text-red-400"
          }`}
        >
          {status.message}
        </p>
      )}
    </div>
  );
}
