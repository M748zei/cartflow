import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import {
  runProductPackage,
  CREATION_TYPES,
  type CreationProductType,
} from "@/lib/ai/skills/product-creator";
import { GroqConfigError } from "@/lib/ai/groq-client";

const BodySchema = z.object({
  productType: z.enum(
    CREATION_TYPES as [CreationProductType, ...CreationProductType[]]
  ),
  subject: z.string().min(1).max(600),
  title: z.string().min(1).max(200),
  outlineSummary: z.string().max(4000).optional(),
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
      { error: "Body requis: { productType, subject, title }" },
      { status: 400 }
    );
  }

  try {
    const pkg = await runProductPackage({
      productType: parsed.data.productType,
      subject: parsed.data.subject,
      title: parsed.data.title,
      outlineSummary: parsed.data.outlineSummary ?? "",
    });
    return NextResponse.json({ package: pkg });
  } catch (err) {
    if (err instanceof GroqConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    const message =
      err instanceof Error ? err.message : "Échec du packaging";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
