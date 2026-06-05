"use client";

import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import ReactMarkdown from "react-markdown";
import { Send, Loader2, Bot, User } from "lucide-react";

function getMessageText(message: UIMessage): string {
  return message.parts
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("");
}

export function CopilotChat({ productId }: { productId: string }) {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: { productId },
    }),
  });

  const isBusy = status === "streaming" || status === "submitted";

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, status]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || isBusy) return;
    sendMessage({ text });
    setInput("");
  }

  return (
    <div className="flex flex-col">
      <div
        ref={scrollRef}
        className="max-h-64 min-h-[8rem] space-y-3 overflow-y-auto pr-1 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-border-subtle"
      >
        {messages.length === 0 && (
          <p className="py-6 text-center text-xs text-gray-600">
            Posez une question ou demandez une modification du contenu généré.
          </p>
        )}

        {messages.map((message) => {
          const text = getMessageText(message);
          if (!text) return null;

          const isUser = message.role === "user";

          return (
            <div
              key={message.id}
              className={`flex gap-2 ${isUser ? "flex-row-reverse" : "flex-row"}`}
            >
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                  isUser ? "bg-[#1f2937]" : "bg-emerald/15"
                }`}
              >
                {isUser ? (
                  <User className="h-3.5 w-3.5 text-gray-400" />
                ) : (
                  <Bot className="h-3.5 w-3.5 text-emerald" />
                )}
              </div>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  isUser
                    ? "bg-[#1f2937] text-gray-100"
                    : "border border-border-subtle/50 bg-white/5 text-gray-200"
                }`}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap">{text}</p>
                ) : (
                  <div className="ai-markdown copilot-markdown text-sm">
                    <ReactMarkdown>{text}</ReactMarkdown>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isBusy && (
          <div className="flex items-center gap-2 px-2 text-xs text-gold">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            L&apos;IA analyse vos données…
          </div>
        )}
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-gold/30 bg-gold/5 px-3 py-2 text-xs text-gold">
          {error.message}
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        className="sticky bottom-0 mt-4 border-t border-[#1f2937] bg-[#0d0d0d] pt-3"
      >
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isBusy}
            placeholder="Demandez une modification (ex: Rends le texte plus court…)"
            className="flex-1 rounded-lg border border-border-subtle bg-[#050505] px-3 py-2.5 text-sm text-gray-100 placeholder:text-gray-600 focus:border-emerald focus:outline-none focus:ring-1 focus:ring-emerald"
          />
          <button
            type="submit"
            disabled={isBusy || !input.trim()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald text-abyss transition-opacity hover:bg-emerald-hover disabled:opacity-40"
            aria-label="Envoyer"
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
