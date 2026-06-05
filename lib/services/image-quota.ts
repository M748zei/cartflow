import { isLocalMode } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getImageUsageCount as localGetCount,
  getLastImageUsageAt as localGetLastAt,
  recordImageUsage as localRecord,
} from "@/lib/local-db";

export interface ImageQuotaConfig {
  dailyLimit: number;
  hourlyLimit: number;
  cooldownSec: number;
  globalDailyLimit: number;
}

export interface ImageQuotaStatus {
  allowed: boolean;
  reason?: string;
  dailyUsed: number;
  dailyLimit: number;
  hourlyUsed: number;
  hourlyLimit: number;
  cooldownSec: number;
  retryAfterSec?: number;
}

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

export function getImageQuotaConfig(): ImageQuotaConfig {
  return {
    dailyLimit: envInt("IMAGE_GEN_DAILY_LIMIT", 15),
    hourlyLimit: envInt("IMAGE_GEN_HOURLY_LIMIT", 5),
    cooldownSec: envInt("IMAGE_GEN_COOLDOWN_SEC", 8),
    globalDailyLimit: envInt("IMAGE_GEN_GLOBAL_DAILY_LIMIT", 200),
  };
}

function sinceHours(h: number): string {
  return new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
}

function sinceDays(d: number): string {
  return new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString();
}

async function supabaseCount(
  userId: string | null,
  since: string
): Promise<number> {
  const supabase = userId ? await createClient() : createAdminClient();
  let q = supabase
    .from("image_generations")
    .select("id", { count: "exact", head: true })
    .gte("created_at", since);
  if (userId) q = q.eq("user_id", userId);
  const { count, error } = await q;
  if (error) return 0;
  return count ?? 0;
}

async function supabaseLastAt(userId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("image_generations")
    .select("created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.created_at ?? null;
}

export async function checkImageQuota(
  userId: string
): Promise<ImageQuotaStatus> {
  const cfg = getImageQuotaConfig();
  const hourAgo = sinceHours(1);
  const dayAgo = sinceDays(1);

  let hourlyUsed: number;
  let dailyUsed: number;
  let lastAt: string | null;

  if (isLocalMode()) {
    hourlyUsed = await localGetCount(userId, hourAgo);
    dailyUsed = await localGetCount(userId, dayAgo);
    lastAt = await localGetLastAt(userId);
  } else {
    hourlyUsed = await supabaseCount(userId, hourAgo);
    dailyUsed = await supabaseCount(userId, dayAgo);
    lastAt = await supabaseLastAt(userId);
  }

  const globalDailyUsed = isLocalMode()
    ? await localGetCount(null, dayAgo)
    : await supabaseCount(null, dayAgo);

  const base: ImageQuotaStatus = {
    allowed: true,
    dailyUsed,
    dailyLimit: cfg.dailyLimit,
    hourlyUsed,
    hourlyLimit: cfg.hourlyLimit,
    cooldownSec: cfg.cooldownSec,
  };

  if (cfg.globalDailyLimit > 0 && globalDailyUsed >= cfg.globalDailyLimit) {
    return {
      ...base,
      allowed: false,
      reason:
        "Quota global de la plateforme atteint pour aujourd'hui. Réessayez demain.",
    };
  }

  if (cfg.dailyLimit > 0 && dailyUsed >= cfg.dailyLimit) {
    return {
      ...base,
      allowed: false,
      reason: `Limite quotidienne atteinte (${cfg.dailyLimit} images/jour). Réessayez demain.`,
    };
  }

  if (cfg.hourlyLimit > 0 && hourlyUsed >= cfg.hourlyLimit) {
    return {
      ...base,
      allowed: false,
      reason: `Limite horaire atteinte (${cfg.hourlyLimit} images/heure). Réessayez plus tard.`,
      retryAfterSec: 3600,
    };
  }

  if (cfg.cooldownSec > 0 && lastAt) {
    const elapsed = (Date.now() - new Date(lastAt).getTime()) / 1000;
    if (elapsed < cfg.cooldownSec) {
      const wait = Math.ceil(cfg.cooldownSec - elapsed);
      return {
        ...base,
        allowed: false,
        reason: `Patientez ${wait}s avant une nouvelle génération.`,
        retryAfterSec: wait,
      };
    }
  }

  return base;
}

export async function recordImageGeneration(
  userId: string,
  meta?: { prompt?: string; ratio?: string; model?: string }
): Promise<void> {
  if (isLocalMode()) {
    await localRecord(userId, meta);
    return;
  }
  const supabase = await createClient();
  await supabase.from("image_generations").insert({
    user_id: userId,
    prompt_preview: meta?.prompt?.slice(0, 200) ?? null,
    ratio: meta?.ratio ?? null,
    model: meta?.model ?? null,
  });
}
