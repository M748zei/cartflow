"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth/session";
import { updateUserSettings, setPersona } from "@/lib/data/repository";
import { generateApiKey } from "@/lib/local-db";

export interface SettingsActionState {
  ok: boolean;
  message: string;
}

export async function saveSettingsAction(
  _prev: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const user = await getSessionUser();
  if (!user) return { ok: false, message: "Session expirée" };

  // L'URL boutique est verrouillée à la valeur fournie à l'inscription :
  // on ne met à jour que la clé API ici.
  const apiKeyRaw = String(formData.get("chariowApiKey") ?? "").trim();

  const result = await updateUserSettings(user.id, {
    chariowApiKey: apiKeyRaw || null,
  });

  revalidatePath("/parametres");
  return result;
}

export async function generateKeyAction(
  prev: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  void prev;
  void formData;
  const user = await getSessionUser();
  if (!user) return { ok: false, message: "Session expirée" };

  const key = generateApiKey();
  const result = await updateUserSettings(user.id, { chariowApiKey: key });

  revalidatePath("/parametres");
  if (!result.ok) return result;
  return { ok: true, message: `Nouvelle clé générée : ${key}` };
}

export async function savePersonaAction(
  prev: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  void prev;
  const user = await getSessionUser();
  if (!user) return { ok: false, message: "Session expirée" };

  const persona = String(formData.get("persona") ?? "").trim();
  const result = await setPersona(user.id, persona || null);

  revalidatePath("/parametres");
  if (!result.ok) {
    return { ok: false, message: "Échec de l'enregistrement du persona" };
  }
  return { ok: true, message: "Audience cible enregistrée" };
}
