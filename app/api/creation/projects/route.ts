import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import {
  listCreationProjects,
  saveCreationProject,
} from "@/lib/data/repository";
import { CREATION_TYPES, type CreationProductType } from "@/lib/ai/skills/product-creator";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  const projects = await listCreationProjects(user.id);
  return NextResponse.json({ projects });
}

const ItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().default(""),
  content: z.string().default(""),
});

const SectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().default(""),
  content: z.string().default(""),
  items: z.array(ItemSchema).default([]),
});

const PackageSchema = z
  .object({
    coverPrompt: z.string().default(""),
    concepts: z.array(z.string()).default([]),
    recommendedPrice: z.number().default(0),
    description: z.string().default(""),
  })
  .nullable();

const SaveSchema = z.object({
  id: z.string().optional(),
  product_type: z.enum(
    CREATION_TYPES as [CreationProductType, ...CreationProductType[]]
  ),
  subject: z.string().max(600).default(""),
  title: z.string().max(200).default(""),
  tagline: z.string().max(400).default(""),
  sections: z.array(SectionSchema).default([]),
  package: PackageSchema.default(null),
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

  const parsed = SaveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Projet invalide" },
      { status: 400 }
    );
  }

  const saved = await saveCreationProject(user.id, parsed.data);
  if (!saved) {
    return NextResponse.json(
      { error: "Échec de l'enregistrement" },
      { status: 500 }
    );
  }
  return NextResponse.json({ project: saved });
}
