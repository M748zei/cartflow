import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { updateProductFields } from "@/lib/data/repository";

const BodySchema = z
  .object({
    title: z.string().min(1).max(300).optional(),
    description: z.string().max(5000).optional(),
    price: z.number().nonnegative().optional(),
    image_url: z.string().max(3_000_000).nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "Aucun champ à mettre à jour",
  });

type RouteContext = { params: { id: string } };

export async function PATCH(request: NextRequest, context: RouteContext) {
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
      { error: parsed.error.issues[0]?.message ?? "Body invalide" },
      { status: 400 }
    );
  }

  const updated = await updateProductFields(
    user.id,
    context.params.id,
    parsed.data
  );

  if (!updated) {
    return NextResponse.json(
      { error: "Produit introuvable ou mise à jour impossible" },
      { status: 404 }
    );
  }

  return NextResponse.json({ product: updated });
}
