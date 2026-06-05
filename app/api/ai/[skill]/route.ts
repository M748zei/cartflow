import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { resolveProductContext } from "@/lib/ai/product-context";
import { executeSkill, parseSkillParam } from "@/lib/ai/skills";
import { GroqConfigError } from "@/lib/ai/groq-client";

const BodySchema = z.object({
  productId: z.string().min(1),
  action: z.string().min(1),
});

type RouteContext = { params: { skill: string } };

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const skillId = parseSkillParam(context.params.skill);
  if (!skillId) {
    return NextResponse.json(
      { error: "Skill invalide. Utilisez: content, conversion, retention, visual" },
      { status: 400 }
    );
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
      { error: "Body requis: { productId, action }" },
      { status: 400 }
    );
  }

  const { productId, action } = parsed.data;

  try {
    const product = await resolveProductContext(user.id, productId);
    if (!product) {
      return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
    }

    const result = await executeSkill(skillId, action, product);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof GroqConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }

    const message =
      err instanceof Error ? err.message : "Erreur lors de l'exécution du skill IA";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
