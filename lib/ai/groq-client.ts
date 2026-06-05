import Groq from "groq-sdk";

const DEFAULT_MODEL =
  process.env.GROQ_MODEL ?? "llama-3.1-8b-instant";

let singleton: Groq | null = null;

export class GroqConfigError extends Error {
  constructor() {
    super(
      "GROQ_API_KEY manquante. Ajoutez-la dans .env.local pour activer le Cerveau IA."
    );
    this.name = "GroqConfigError";
  }
}

/** Client Groq singleton — server-side uniquement */
export function getGroqClient(): Groq {
  if (singleton) return singleton;

  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new GroqConfigError();
  }

  singleton = new Groq({ apiKey });
  return singleton;
}

export function getGroqModel(): string {
  return DEFAULT_MODEL;
}

export interface ChatCompletionOptions {
  temperature?: number;
  maxTokens?: number;
}

/**
 * Appel Groq unifié — force une réponse textuelle directe.
 */
export async function completeChat(
  systemPrompt: string,
  userPrompt: string,
  options: ChatCompletionOptions = {}
): Promise<string> {
  const groq = getGroqClient();
  const { temperature = 0.72, maxTokens = 1200 } = options;

  const completion = await groq.chat.completions.create({
    model: getGroqModel(),
    temperature,
    max_tokens: maxTokens,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const text = completion.choices[0]?.message?.content?.trim();
  if (!text) {
    throw new Error("Réponse vide de Groq. Réessayez.");
  }

  return text;
}

/**
 * Appel Groq en mode JSON structuré (response_format json_object).
 * Le prompt doit demander explicitement du JSON.
 */
export async function completeJson<T>(
  systemPrompt: string,
  userPrompt: string,
  options: ChatCompletionOptions = {}
): Promise<T> {
  const groq = getGroqClient();
  const { temperature = 0.5, maxTokens = 1800 } = options;

  const completion = await groq.chat.completions.create({
    model: getGroqModel(),
    temperature,
    max_tokens: maxTokens,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const text = completion.choices[0]?.message?.content?.trim();
  if (!text) {
    throw new Error("Réponse vide de Groq. Réessayez.");
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error("Réponse IA non structurée (JSON invalide). Réessayez.");
  }
}

/** Règle globale injectée dans tous les system prompts */
export const DIRECT_OUTPUT_RULE = `RÈGLE ABSOLUE : Réponds UNIQUEMENT avec le contenu demandé. Interdit : "Voici", "Bien sûr", préambules, conclusions méta. Commence directement par le livrable.`;
