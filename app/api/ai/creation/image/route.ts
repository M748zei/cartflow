import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import {
  checkImageQuota,
  recordImageGeneration,
} from "@/lib/services/image-quota";

export const maxDuration = 120;

const BodySchema = z.object({
  prompt: z.string().min(3).max(1500),
  ratio: z.enum(["4:5", "1:1", "16:9"]).default("4:5"),
  seed: z.number().int().optional(),
});

const DIMS: Record<string, { w: number; h: number; openai: string }> = {
  "4:5": { w: 832, h: 1040, openai: "1024x1536" },
  "1:1": { w: 1024, h: 1024, openai: "1024x1024" },
  "16:9": { w: 1280, h: 720, openai: "1536x1024" },
};

async function generateOpenAI(
  key: string,
  prompt: string,
  size: string
): Promise<{ image: string } | { error: string; status: number }> {
  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-image-1",
      prompt: `${prompt}, professional product cover, high quality`,
      size,
      n: 1,
    }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    return {
      error: data?.error?.message ?? `OpenAI erreur ${res.status}`,
      status: 502,
    };
  }
  const b64 = data?.data?.[0]?.b64_json;
  if (!b64) return { error: "Réponse OpenAI invalide", status: 502 };
  return { image: `data:image/png;base64,${b64}` };
}

async function generatePollinations(
  key: string,
  prompt: string,
  w: number,
  h: number,
  seed: number,
  model: string
): Promise<{ image: string } | { error: string; status: number }> {
  const enhanced = `${prompt}, professional product cover, high quality, sharp, 8k`;
  const params = new URLSearchParams({
    model,
    width: String(w),
    height: String(h),
    seed: String(seed),
    nologo: "true",
    referrer: "cartflow",
  });
  // Nouvelle API Pollinations (gen.pollinations.ai), clé sk_ côté serveur.
  const url = `https://gen.pollinations.ai/image/${encodeURIComponent(
    enhanced
  )}?${params.toString()}`;

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 110_000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "CartFlow/1.0",
        Authorization: `Bearer ${key}`,
      },
    });
    const ct = res.headers.get("content-type") || "";
    if (res.ok && ct.startsWith("image/")) {
      const buf = Buffer.from(await res.arrayBuffer());
      return { image: `data:${ct};base64,${buf.toString("base64")}` };
    }
    // Erreurs JSON normalisées de l'API
    const data = await res.json().catch(() => null);
    const apiMsg = data?.error?.message as string | undefined;
    if (res.status === 401)
      return { error: "Clé Pollinations invalide.", status: 502 };
    if (res.status === 402)
      return {
        error: "Solde Pollen insuffisant. Rechargez sur enter.pollinations.ai.",
        status: 402,
      };
    if (res.status === 403)
      return {
        error: "La clé n'a pas la permission de générer des images.",
        status: 502,
      };
    return {
      error: apiMsg ?? `Génération indisponible (${res.status})`,
      status: 502,
    };
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    return {
      error: aborted ? "La génération a expiré." : "Échec de la génération",
      status: aborted ? 504 : 500,
    };
  } finally {
    clearTimeout(t);
  }
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Body requis: { prompt, ratio? }" },
      { status: 400 }
    );
  }

  const quota = await checkImageQuota(user.id);
  if (!quota.allowed) {
    return NextResponse.json(
      {
        error: quota.reason ?? "Quota de génération atteint",
        quota,
      },
      {
        status: 429,
        headers: quota.retryAfterSec
          ? { "Retry-After": String(quota.retryAfterSec) }
          : undefined,
      }
    );
  }

  const { prompt, ratio } = parsed.data;
  const dims = DIMS[ratio];
  const seed = parsed.data.seed ?? Math.floor(Math.random() * 1_000_000);

  const pollKey =
    process.env.POLLINATIONS_API_KEY || process.env.POLLINATIONS_TOKEN;
  const openaiKey = process.env.OPENAI_API_KEY;
  const pollModel = process.env.POLLINATIONS_IMAGE_MODEL || "flux";

  if (!pollKey && !openaiKey) {
    return NextResponse.json(
      {
        error:
          "Génération d'images non configurée. Ajoutez POLLINATIONS_API_KEY (sk_…) ou OPENAI_API_KEY dans .env.local.",
      },
      { status: 503 }
    );
  }

  const result = pollKey
    ? await generatePollinations(pollKey, prompt, dims.w, dims.h, seed, pollModel)
    : await generateOpenAI(openaiKey!, prompt, dims.openai);

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  await recordImageGeneration(user.id, {
    prompt,
    ratio,
    model: pollKey ? pollModel : "gpt-image-1",
  });

  const updatedQuota = await checkImageQuota(user.id);
  return NextResponse.json({
    image: result.image,
    seed,
    quota: updatedQuota,
  });
}
