import Groq from "groq-sdk";
import { z } from "zod";
import { getGroqClient, GroqConfigError } from "@/lib/ai/groq-client";

export const RADAR_SECTORS = [
  "Business",
  "Santé",
  "Productivité",
  "Design",
  "Tech",
  "Finance",
  "Créativité",
  "Développement personnel",
] as const;

export const RADAR_FORMATS = [
  { id: "ebook" as const, label: "E-book / Guide", emoji: "📚" },
  { id: "formation" as const, label: "Formation Vidéo", emoji: "🎬" },
  { id: "template" as const, label: "Template / Pack", emoji: "🛠️" },
];

export const RADAR_EXPERTISE = [
  { id: "debutant" as const, label: "Débutant" },
  { id: "intermediaire" as const, label: "Intermédiaire" },
  { id: "expert" as const, label: "Expert" },
] as const;

export type RadarSector = (typeof RADAR_SECTORS)[number];
export type RadarFormat = (typeof RADAR_FORMATS)[number]["id"];
export type RadarExpertise = (typeof RADAR_EXPERTISE)[number]["id"];

const ScoreSchema = z.object({
  demande: z.number().min(0).max(100),
  concurrence: z.number().min(0).max(100),
  faisabilite: z.number().min(0).max(100),
});

const IdeaSchema = z.object({
  titre_hook: z.string().min(8),
  micro_niche_cible: z.string().min(8),
  le_pain_point_profond: z.string().min(12),
  USP_strategie: z.string().min(12),
  mini_outline: z.array(z.string()).min(3).max(5),
  score_radar: ScoreSchema,
});

const ResponseSchema = z.object({
  idees: z.array(IdeaSchema).length(3),
});

export type DeepRadarIdea = z.infer<typeof IdeaSchema>;
export type DeepRadarResult = z.infer<typeof ResponseSchema>;

const SYSTEM_PROMPT = `Tu es une équipe de 3 experts fusionnés :
1) Analyste de Tendances — volumes de recherche simulés, signaux marché, gaps.
2) Psychologue Consommateur — douleurs profondes, déclencheurs d'achat irrationnels.
3) Copywriter Stratégique — hooks, USP, promesses mesurables.

MISSION : Produire exactement 3 opportunités de produits INFO/DIGITAUX ultra-spécialisés (E-book, Formation vidéo, Template/Pack).

INTERDICTIONS ABSOLUES :
- Aucune idée générique ("guide du marketing", "formation Excel basique").
- Aucun logiciel, SaaS, application mobile ou outil tech à développer.
- Aucun préambule, aucun texte hors JSON.

OBLIGATIONS :
- Spécialisation chirurgicale : micro-niches avec audience précise (métier, situation, géo si pertinent).
- Simuler une étude de marché : tendance montante, volume recherche estimé, concurrence existante.
- Identifier le "Market Gap" dans l'USP_strategie.
- mini_outline : exactement 3 modules/chapitres actionnables.
- score_radar : entiers 0-100 (demande=forte demande, concurrence=pression concurrentielle HAUTE, faisabilite=facilité de création pour le niveau d'expertise indiqué).

Réponds UNIQUEMENT en JSON valide :
{
  "idees": [
    {
      "titre_hook": "...",
      "micro_niche_cible": "...",
      "le_pain_point_profond": "...",
      "USP_strategie": "...",
      "mini_outline": ["...", "...", "..."],
      "score_radar": { "demande": 0, "concurrence": 0, "faisabilite": 0 }
    }
  ]
}`;

function radarModel(): string {
  return (
    process.env.GROQ_RADAR_MODEL?.trim() ||
    process.env.GROQ_MODEL?.trim() ||
    "llama-3.1-8b-instant"
  );
}

export interface DeepRadarInput {
  secteur: RadarSector;
  format: RadarFormat;
  expertise: RadarExpertise;
  contexte: string;
}

export async function runDeepRadar(
  input: DeepRadarInput
): Promise<DeepRadarResult> {
  const formatLabel =
    RADAR_FORMATS.find((f) => f.id === input.format)?.label ?? input.format;
  const expertiseLabel =
    RADAR_EXPERTISE.find((e) => e.id === input.expertise)?.label ??
    input.expertise;

  const userPrompt = `Analyse stratégique demandée :

Secteur : ${input.secteur}
Format produit : ${formatLabel}
Niveau d'expertise de l'auteur : ${expertiseLabel}

Point de départ / douleur observée par l'utilisateur :
"${input.contexte.trim()}"

Génère 3 opportunités profondes et rentables. Chaque idée doit être un ${formatLabel} distinct, avec un angle différent.`;

  let groq: Groq;
  try {
    groq = getGroqClient();
  } catch (err) {
    if (err instanceof GroqConfigError) throw err;
    throw err;
  }

  const completion = await groq.chat.completions.create({
    model: radarModel(),
    temperature: 0.62,
    max_tokens: 2800,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
  });

  const text = completion.choices[0]?.message?.content?.trim();
  if (!text) {
    throw new Error("Réponse vide de Groq. Réessayez.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Réponse IA non structurée (JSON invalide). Réessayez.");
  }

  const validated = ResponseSchema.safeParse(parsed);
  if (!validated.success) {
    throw new Error(
      "Format de réponse IA incomplet. Relancez l'analyse."
    );
  }

  return validated.data;
}
