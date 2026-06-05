import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { GroqConfigError } from "@/lib/ai/groq-client";
import {
  runDeepRadar,
  RADAR_SECTORS,
  RADAR_FORMATS,
  RADAR_EXPERTISE,
  type RadarSector,
} from "@/lib/ai/skills/deep-radar";

const BodySchema = z.object({
  secteur: z.enum(RADAR_SECTORS as unknown as [RadarSector, ...RadarSector[]]),
  format: z.enum(
    RADAR_FORMATS.map((f) => f.id) as [
      (typeof RADAR_FORMATS)[number]["id"],
      ...(typeof RADAR_FORMATS)[number]["id"][],
    ]
  ),
  expertise: z.enum(
    RADAR_EXPERTISE.map((e) => e.id) as [
      (typeof RADAR_EXPERTISE)[number]["id"],
      ...(typeof RADAR_EXPERTISE)[number]["id"][],
    ]
  ),
  contexte: z.string().min(12).max(1200),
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
      {
        error:
          "Paramètres requis : secteur, format, expertise, contexte (12+ caractères).",
      },
      { status: 400 }
    );
  }

  try {
    const result = await runDeepRadar(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof GroqConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    const message =
      err instanceof Error ? err.message : "Échec de l'analyse radar";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
