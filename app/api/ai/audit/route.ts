import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { resolveProductContext } from "@/lib/ai/product-context";
import { runProductAudit } from "@/lib/ai/skills/product-auditor";
import { saveProductAudit } from "@/lib/data/repository";
import { GroqConfigError } from "@/lib/ai/groq-client";

const BodySchema = z.object({ productId: z.string().min(1) });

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
      { error: "Body requis: { productId }" },
      { status: 400 }
    );
  }

  try {
    const product = await resolveProductContext(user.id, parsed.data.productId);
    if (!product) {
      return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
    }

    const result = await runProductAudit(product);
    const saved = await saveProductAudit(user.id, product.id, result);

    return NextResponse.json({ audit: saved ?? result });
  } catch (err) {
    if (err instanceof GroqConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    const message =
      err instanceof Error ? err.message : "Échec de l'audit IA";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
