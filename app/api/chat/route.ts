import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { groq } from "@ai-sdk/groq";
import { getSessionUser } from "@/lib/auth/session";
import { resolveProductContext } from "@/lib/ai/product-context";
import { buildCopilotSystemPrompt } from "@/lib/ai/chat-system-prompt";
import { GroqConfigError } from "@/lib/ai/groq-client";

export const maxDuration = 30;

const CHAT_MODEL =
  process.env.GROQ_MODEL ?? "llama-3.1-8b-instant";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return new Response("Non authentifié", { status: 401 });
  }

  let body: { messages?: UIMessage[]; productId?: string };
  try {
    body = await req.json();
  } catch {
    return new Response("JSON invalide", { status: 400 });
  }

  const { messages, productId } = body;

  if (!productId || !messages?.length) {
    return new Response("productId et messages requis", { status: 400 });
  }

  try {
    const product = await resolveProductContext(user.id, productId);
    if (!product) {
      return new Response("Produit introuvable", { status: 404 });
    }

    const apiKey = process.env.GROQ_API_KEY?.trim();
    if (!apiKey) {
      throw new GroqConfigError();
    }

    const result = streamText({
      model: groq(CHAT_MODEL),
      system: buildCopilotSystemPrompt(product),
      messages: await convertToModelMessages(messages),
      temperature: 0.7,
      maxOutputTokens: 1024,
    });

    return result.toUIMessageStreamResponse({
      originalMessages: messages,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erreur du copilote IA";
    const status =
      err instanceof GroqConfigError || message.includes("GROQ_API_KEY")
        ? 503
        : 500;
    return new Response(message, { status });
  }
}
