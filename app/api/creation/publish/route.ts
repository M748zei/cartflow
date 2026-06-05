import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { addProduct } from "@/lib/data/repository";

const BodySchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(20000).default(""),
  price: z.number().min(0).default(0),
  image_url: z.string().max(3_000_000).nullable().optional(),
});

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
      { error: "Body requis: { title, description, price }" },
      { status: 400 }
    );
  }

  const product = await addProduct(user.id, {
    title: parsed.data.title,
    description: parsed.data.description,
    price: parsed.data.price,
    image_url: parsed.data.image_url ?? null,
  });

  if (!product) {
    return NextResponse.json(
      { error: "Échec de la publication" },
      { status: 500 }
    );
  }
  return NextResponse.json({ product });
}
