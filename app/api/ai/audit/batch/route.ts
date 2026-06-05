import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { resolveProductContext } from "@/lib/ai/product-context";
import { runProductAudit } from "@/lib/ai/skills/product-auditor";
import { getProducts, saveProductAudit } from "@/lib/data/repository";
import { GroqConfigError } from "@/lib/ai/groq-client";

export async function POST() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  try {
    const products = await getProducts(user.id);
    if (products.length === 0) {
      return NextResponse.json(
        { error: "Aucun produit à auditer" },
        { status: 422 }
      );
    }

    const results = await Promise.all(
      products.map(async (p) => {
        const ctx = await resolveProductContext(user.id, p.id);
        if (!ctx) return null;
        const audit = await runProductAudit(ctx);
        await saveProductAudit(user.id, p.id, audit);
        return { id: p.id, title: p.title, score: audit.score };
      })
    );

    const audited = results
      .filter((r): r is { id: string; title: string; score: number } => !!r)
      .sort((a, b) => a.score - b.score);

    return NextResponse.json({
      audited: audited.length,
      results: audited,
    });
  } catch (err) {
    if (err instanceof GroqConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    const message =
      err instanceof Error ? err.message : "Échec de l'audit groupé";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
