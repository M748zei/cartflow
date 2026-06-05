import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { listContents, saveContent, deleteContent } from "@/lib/data/repository";

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const productId = request.nextUrl.searchParams.get("productId") ?? undefined;
  const contents = await listContents(user.id, productId);
  return NextResponse.json({ contents });
}

const PostSchema = z.object({
  productId: z.string().nullable().optional(),
  kind: z.string().min(1).max(60),
  label: z.string().min(1).max(160),
  content: z.string().min(1).max(20000),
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

  const parsed = PostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Body requis: { kind, label, content, productId? }" },
      { status: 400 }
    );
  }

  const saved = await saveContent(user.id, {
    productId: parsed.data.productId ?? null,
    kind: parsed.data.kind,
    label: parsed.data.label,
    content: parsed.data.content,
  });

  if (!saved) {
    return NextResponse.json(
      { error: "Échec de l'enregistrement" },
      { status: 500 }
    );
  }

  return NextResponse.json({ content: saved });
}

export async function DELETE(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Paramètre id requis" }, { status: 400 });
  }

  const ok = await deleteContent(user.id, id);
  return NextResponse.json({ ok });
}
