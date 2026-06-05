import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import { join, extname } from "path";
import { isLocalMode } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";

const DATA_DIR = join(process.cwd(), ".data");
const UPLOADS_DIR = join(DATA_DIR, "uploads");
const BUCKET = "product-images";

export const IMAGE_UPLOAD_MAX_BYTES = 5 * 1024 * 1024; // 5 Mo

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_TYPES.has(file.type)) {
    return "Format non supporté. Utilisez JPG, PNG, WebP ou GIF.";
  }
  if (file.size > IMAGE_UPLOAD_MAX_BYTES) {
    return "Image trop lourde (max 5 Mo).";
  }
  return null;
}

function extensionFor(file: File): string {
  return EXT_BY_TYPE[file.type] ?? (extname(file.name) || ".jpg");
}

async function uploadLocal(
  userId: string,
  buffer: Buffer,
  ext: string
): Promise<string> {
  const dir = join(UPLOADS_DIR, userId);
  await mkdir(dir, { recursive: true });
  const filename = `${randomUUID()}${ext}`;
  await writeFile(join(dir, filename), buffer);
  return `/api/uploads/${userId}/${filename}`;
}

async function uploadSupabase(
  userId: string,
  buffer: Buffer,
  ext: string,
  contentType: string
): Promise<string> {
  const supabase = await createClient();
  const path = `${userId}/${randomUUID()}${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, buffer, { contentType, upsert: false });
  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadUserImage(
  userId: string,
  file: File
): Promise<{ url: string } | { error: string }> {
  const validation = validateImageFile(file);
  if (validation) return { error: validation };

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = extensionFor(file);

  try {
    const url = isLocalMode()
      ? await uploadLocal(userId, buffer, ext)
      : await uploadSupabase(userId, buffer, ext, file.type);
    return { url };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Échec de l'upload";
    return { error: message };
  }
}
