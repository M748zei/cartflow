"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSiteUrl } from "@/lib/auth/site-url";
import { isLocalMode } from "@/lib/config";
import {
  localCreateUser,
  localFindUserByEmail,
  localReplaceProducts,
  localVerifyLogin,
} from "@/lib/local/store";
import { setLocalSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { chariowSyncFromUrl } from "@/lib/services/chariow-sync";
import { chariowApiImportProducts } from "@/lib/services/chariow-api";
import { syncProducts, updateUserSettings } from "@/lib/data/repository";
import type { SyncedProductInput } from "@/lib/types/database";

export interface SignUpState {
  error?: string;
}

export async function signInWithGoogle() {
  if (isLocalMode()) {
    redirect(
      `/login?error=${encodeURIComponent("Connexion Google indisponible en mode local")}`
    );
  }

  const siteUrl = getSiteUrl();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${siteUrl}/auth/callback?next=/produits`,
    },
  });

  if (error || !data.url) {
    redirect(
      `/login?error=${encodeURIComponent(
        error?.message ?? "Impossible de démarrer la connexion Google"
      )}`
    );
  }

  redirect(data.url);
}

export async function signIn(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (isLocalMode()) {
    const user = await localVerifyLogin(email, password);
    if (!user) {
      redirect(
        `/login?error=${encodeURIComponent("Email ou mot de passe incorrect")}`
      );
    }
    await setLocalSession(user.id);
    revalidatePath("/", "layout");
    redirect("/");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signUp(
  prev: SignUpState,
  formData: FormData
): Promise<SignUpState> {
  void prev;
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const storeUrl = String(formData.get("storeUrl") ?? "").trim();
  const apiKey = String(formData.get("apiKey") ?? "").trim();

  if (!email || !password) {
    return { error: "Email et mot de passe requis" };
  }
  if (!storeUrl) {
    return { error: "L'URL de votre boutique Chariow est obligatoire" };
  }

  // Synchronisation OBLIGATOIRE à l'inscription, AVANT de confirmer la création
  // du compte. Si une clé API officielle est fournie → import authentifié
  // (fiable), sinon fallback scraping de l'URL publique.
  let products: SyncedProductInput[];
  let resolvedStoreUrl = storeUrl;
  try {
    if (apiKey) {
      products = await chariowApiImportProducts(apiKey);
    } else {
      const sync = await chariowSyncFromUrl(storeUrl);
      products = sync.products;
      resolvedStoreUrl = sync.storeUrl;
    }
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : "Impossible de synchroniser cette boutique",
    };
  }

  if (apiKey && products.length === 0) {
    return {
      error: "Aucun produit publié trouvé via l'API Chariow",
    };
  }

  if (isLocalMode()) {
    if (await localFindUserByEmail(email)) {
      return { error: "Cet email est déjà utilisé" };
    }
    const user = await localCreateUser(email, password, resolvedStoreUrl);
    await localReplaceProducts(user.id, resolvedStoreUrl, products);
    if (apiKey) {
      await updateUserSettings(user.id, { chariowApiKey: apiKey });
    }
    await setLocalSession(user.id);
    revalidatePath("/", "layout");
    redirect("/produits");
  }

  // Création directe via service_role : compte confirmé, aucun email envoyé
  // (évite les limites d'envoi SMTP et permet une connexion immédiate).
  const admin = createAdminClient();
  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

  let userId = created?.user?.id;

  if (createError) {
    const alreadyExists =
      /already|exist|registered/i.test(createError.message) ||
      createError.status === 422;

    if (alreadyExists) {
      // Compte déjà créé (ex. tentative précédente non confirmée) :
      // on le confirme puis on tente la connexion.
      const { data: list } = await admin.auth.admin.listUsers();
      const existing = list?.users.find(
        (u) => u.email?.toLowerCase() === email.toLowerCase()
      );
      if (existing) {
        userId = existing.id;
        if (!existing.email_confirmed_at) {
          await admin.auth.admin.updateUserById(existing.id, {
            email_confirm: true,
            password,
          });
        }
      } else {
        return { error: createError.message };
      }
    } else {
      return { error: createError.message };
    }
  }

  const supabase = await createClient();
  const { data: signInData, error: signInError } =
    await supabase.auth.signInWithPassword({ email, password });

  if (signInError) {
    return {
      error:
        "Compte créé, mais connexion impossible. Vérifiez vos identifiants.",
    };
  }

  userId = signInData.user?.id ?? userId;

  if (userId) {
    await syncProducts(userId, resolvedStoreUrl, products);
    if (apiKey) {
      await updateUserSettings(userId, { chariowApiKey: apiKey });
    }
  }

  revalidatePath("/", "layout");
  redirect("/produits");
}

export async function signOut() {
  if (isLocalMode()) {
    const { clearLocalSession } = await import("@/lib/auth/session");
    await clearLocalSession();
    redirect("/login");
  }

  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
