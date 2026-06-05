"use client";

import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { KeyRound, Link2, Loader2, ShieldCheck } from "lucide-react";
import { AuthDivider } from "@/components/auth/AuthDivider";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { CartFlowMark } from "@/components/brand/CartFlowLogo";
import { signUp, type SignUpState } from "@/app/(auth)/actions";
import { isLocalMode } from "@/lib/config";

const initialState: SignUpState = {};

function LaunchOverlay() {
  const { pending } = useFormStatus();
  if (!pending) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-abyss/95 backdrop-blur-md">
      <div className="relative flex flex-col items-center px-6 text-center">
        <div className="absolute h-40 w-40 animate-ping rounded-full bg-brand-purple/15" />
        <div className="absolute h-56 w-56 animate-pulse rounded-full bg-brand-pink/10 blur-2xl" />

        <div className="relative shadow-glow">
          <CartFlowMark size={80} />
        </div>

        <h2 className="relative mt-8 text-xl font-semibold text-white">
          Génération de votre laboratoire marketing en cours…
        </h2>
        <p className="relative mt-2 max-w-sm text-sm text-gray-400">
          Analyse de votre boutique Chariow et import intelligent de vos
          produits. Quelques secondes suffisent.
        </p>

        <div className="relative mt-6 flex items-center gap-2 text-sm text-emerald">
          <Loader2 className="h-4 w-4 animate-spin" />
          Synchronisation sécurisée
        </div>
      </div>
    </div>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="btn-primary w-full justify-center gap-2"
    >
      {pending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Création en cours…
        </>
      ) : (
        "Créer mon compte"
      )}
    </button>
  );
}

export function RegisterForm() {
  const [state, formAction] = useFormState(signUp, initialState);

  return (
    <>
      {state.error && (
        <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {state.error}
        </p>
      )}

      {!isLocalMode() && (
        <>
          <GoogleSignInButton label="S'inscrire avec Google" />
          <p className="text-center text-xs text-gray-500">
            Vous pourrez lier votre boutique Chariow ensuite dans les paramètres.
          </p>
          <AuthDivider label="ou par email" />
        </>
      )}

      <form action={formAction} className="space-y-5">
        <LaunchOverlay />

        <div>
          <label htmlFor="email" className="text-sm text-gray-500">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="input-field mt-1.5"
            placeholder="vous@email.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="text-sm text-gray-500">
            Mot de passe
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={6}
            className="input-field mt-1.5"
            placeholder="6 caractères minimum"
          />
        </div>

        <div>
          <label htmlFor="storeUrl" className="text-sm text-gray-500">
            URL de votre boutique Chariow
          </label>
          <div className="relative mt-1.5">
            <Link2 className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <input
              id="storeUrl"
              name="storeUrl"
              type="text"
              required
              className="input-field pl-11"
              placeholder="https://votreboutique.mychariow.shop/"
            />
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-xs text-gray-500">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald" />
            Pour des raisons de sécurité, vous ne pourrez lier qu&apos;une seule
            boutique à ce compte.
          </p>
        </div>

        <div>
          <label htmlFor="apiKey" className="text-sm text-gray-500">
            Clé API Chariow{" "}
            <span className="text-gray-600">(optionnel, recommandé)</span>
          </label>
          <div className="relative mt-1.5">
            <KeyRound className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <input
              id="apiKey"
              name="apiKey"
              type="text"
              className="input-field pl-11 font-mono text-xs"
              placeholder="sk_live_..."
            />
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Import plus fiable via l&apos;API officielle Chariow (Paramètres →
            Clés API). Sans clé, nous importons depuis l&apos;URL publique.
          </p>
        </div>

        <SubmitButton />
      </form>

      <p className="mt-6 text-center text-sm text-gray-500">
        Déjà inscrit ?{" "}
        <Link href="/login" className="text-emerald hover:underline">
          Se connecter
        </Link>
      </p>
    </>
  );
}
