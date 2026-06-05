import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AuthDivider } from "@/components/auth/AuthDivider";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { signIn } from "@/app/(auth)/actions";
import { isLocalMode } from "@/lib/config";

export default function LoginPage({
  searchParams,
}: {
  searchParams: { error?: string; message?: string };
}) {
  return (
    <AuthSplitLayout
      title="Bon retour"
      subtitle="Connectez-vous à votre Operating System Chariow"
    >
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-500 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à la page d&apos;accueil
      </Link>
      {isLocalMode() && (
        <p className="mb-4 rounded-lg border border-emerald/20 bg-emerald/5 px-4 py-3 text-xs text-gray-400">
          Mode local : inscrivez-vous ou connectez-vous avec l&apos;email et le
          mot de passe choisis à l&apos;inscription.
        </p>
      )}
      {searchParams.message && (
        <p className="mb-4 rounded-lg border border-emerald/30 bg-emerald/10 px-4 py-3 text-sm text-emerald">
          {searchParams.message}
        </p>
      )}
      {searchParams.error && (
        <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {searchParams.error}
        </p>
      )}
      {!isLocalMode() && (
        <>
          <GoogleSignInButton />
          <AuthDivider />
        </>
      )}

      <form action={signIn} className="space-y-5">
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
          />
        </div>
        <button type="submit" className="btn-primary w-full">
          Se connecter
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-gray-500">
        Pas encore de compte ?{" "}
        <Link href="/register" className="text-emerald hover:underline">
          Créer un compte
        </Link>
      </p>
    </AuthSplitLayout>
  );
}
