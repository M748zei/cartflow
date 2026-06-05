"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Compass,
  Sparkles,
  Loader2,
  AlertCircle,
  Target,
  TrendingUp,
  Users,
  Zap,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  RADAR_SECTORS,
  RADAR_FORMATS,
  RADAR_EXPERTISE,
  type DeepRadarIdea,
  type RadarFormat,
} from "@/lib/ai/skills/deep-radar";
import { StudioFlowBar } from "@/components/shared/StudioFlowBar";
import { creationUrl } from "@/lib/navigation/studio-links";
import { cn } from "@/lib/utils";

function scoreColor(value: number, invert = false) {
  const v = invert ? 100 - value : value;
  if (v >= 70) return "bg-emerald";
  if (v >= 45) return "bg-gold";
  return "bg-brand-orange";
}

function ScoreBar({
  label,
  value,
  icon: Icon,
  invert,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  invert?: boolean;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 text-gray-400">
          <Icon className="h-3.5 w-3.5" />
          {label}
        </span>
        <span className="font-mono text-gray-300">{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <motion.div
          className={cn("h-full rounded-full", scoreColor(value, invert))}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  );
}

function buildCreationUrl(idea: DeepRadarIdea, format: RadarFormat) {
  const subject = [
    idea.titre_hook,
    `Cible : ${idea.micro_niche_cible}`,
    `Pain point : ${idea.le_pain_point_profond}`,
    `USP : ${idea.USP_strategie}`,
    `Plan : ${idea.mini_outline.join(" | ")}`,
  ].join("\n\n");

  return creationUrl({
    type: format,
    title: idea.titre_hook,
    audience: idea.micro_niche_cible,
    subject,
  });
}

function OpportunityCard({
  idea,
  format,
  index,
}: {
  idea: DeepRadarIdea;
  format: RadarFormat;
  index: number;
}) {
  const formatMeta = RADAR_FORMATS.find((f) => f.id === format)!;

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.5 }}
      className="flex flex-col rounded-3xl border border-white/10 bg-white/[0.035] p-6 shadow-soft backdrop-blur-xl"
    >
      <div className="flex items-start justify-between gap-3">
        <Badge variant="gradient">
          {formatMeta.emoji} {formatMeta.label}
        </Badge>
        <span className="font-mono text-xs text-gray-600">
          #{String(index + 1).padStart(2, "0")}
        </span>
      </div>

      <h3 className="mt-4 text-xl font-bold leading-snug tracking-tight sm:text-2xl">
        <span className="gradient-text">{idea.titre_hook}</span>
      </h3>

      <p className="mt-3 flex items-start gap-2 text-sm text-gray-400">
        <Target className="mt-0.5 h-4 w-4 shrink-0 text-brand-pink" />
        <span>
          <span className="text-gray-500">Micro-niche · </span>
          {idea.micro_niche_cible}
        </span>
      </p>

      <blockquote className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4 text-sm italic leading-relaxed text-gray-200">
        &ldquo;{idea.le_pain_point_profond}&rdquo;
      </blockquote>

      <div className="mt-4 rounded-xl border border-brand-purple/20 bg-brand-purple/5 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-brand-purple">
          USP & Market Gap
        </p>
        <p className="mt-2 text-sm leading-relaxed text-gray-300">
          {idea.USP_strategie}
        </p>
      </div>

      <ul className="mt-4 space-y-2">
        {idea.mini_outline.map((point, i) => (
          <li
            key={i}
            className="flex items-start gap-2 text-sm text-gray-400"
          >
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-pink" />
            {point}
          </li>
        ))}
      </ul>

      <div className="mt-5 space-y-3 border-t border-white/10 pt-5">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
          Score radar
        </p>
        <ScoreBar
          label="Demande"
          value={idea.score_radar.demande}
          icon={TrendingUp}
        />
        <ScoreBar
          label="Concurrence"
          value={idea.score_radar.concurrence}
          icon={Users}
          invert
        />
        <ScoreBar
          label="Faisabilité"
          value={idea.score_radar.faisabilite}
          icon={Zap}
        />
      </div>

      <Button className="mt-6 w-full gap-2" asChild>
        <Link href={buildCreationUrl(idea, format)}>
          <Sparkles className="h-4 w-4" />
          Lancer ce projet
        </Link>
      </Button>
    </motion.article>
  );
}

export function DeepRadarClient() {
  const [secteur, setSecteur] = useState<string>(RADAR_SECTORS[0]);
  const [format, setFormat] = useState<RadarFormat>("ebook");
  const [expertise, setExpertise] = useState<string>("intermediaire");
  const [contexte, setContexte] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ideas, setIdeas] = useState<DeepRadarIdea[] | null>(null);

  async function scan() {
    if (contexte.trim().length < 12) {
      setError("Décrivez votre observation en au moins 12 caractères.");
      return;
    }
    setLoading(true);
    setError(null);
    setIdeas(null);
    try {
      const res = await fetch("/api/ai/deep-radar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secteur, format, expertise, contexte }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Échec de l'analyse");
        return;
      }
      setIdeas(data.idees ?? []);
    } catch {
      setError("Erreur réseau. Réessayez.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-6">
      <StudioFlowBar current="radar" className="mb-6" />

    <div className="grid gap-8 xl:grid-cols-[380px_1fr]">
      {/* Panneau contexte */}
      <aside className="card-panel h-fit xl:sticky xl:top-8">
        <div className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-brand-pink" />
          <h2 className="text-lg font-semibold text-white">Le contexte</h2>
        </div>
        <p className="mt-2 text-sm text-gray-500">
          Calibrez l&apos;IA puis décrivez une douleur ou tendance observée.
        </p>

        <div className="mt-6 space-y-5">
          <div>
            <label className="text-xs font-medium uppercase tracking-wide text-gray-500">
              Secteur
            </label>
            <select
              value={secteur}
              onChange={(e) => setSecteur(e.target.value)}
              className="input-field mt-2"
            >
              {RADAR_SECTORS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium uppercase tracking-wide text-gray-500">
              Format
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {RADAR_FORMATS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFormat(f.id)}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-sm transition-all",
                    format === f.id
                      ? "border-brand-pink/50 bg-brand-pink/10 text-white shadow-glow-pink"
                      : "border-white/10 bg-white/5 text-gray-400 hover:border-white/20"
                  )}
                >
                  {f.emoji} {f.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium uppercase tracking-wide text-gray-500">
              Expertise de l&apos;auteur
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {RADAR_EXPERTISE.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => setExpertise(e.id)}
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-sm transition-all",
                    expertise === e.id
                      ? "border-brand-purple/50 bg-brand-purple/15 text-white"
                      : "border-white/10 text-gray-400 hover:text-white"
                  )}
                >
                  {e.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium uppercase tracking-wide text-gray-500">
              Amplification IA
            </label>
            <textarea
              value={contexte}
              onChange={(e) => setContexte(e.target.value)}
              rows={5}
              placeholder="Quelle douleur ou tendance avez-vous observée ? (Donnez un point de départ à l'IA...)"
              className="input-field mt-2 resize-y"
            />
            <p className="mt-2 text-xs text-gray-600">
              Ex : Les vendeuses de pagnes sur WhatsApp galèrent à transformer
              les discussions en commandes payées…
            </p>
          </div>

          {error && (
            <p className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </p>
          )}

          <Button
            className="w-full gap-2"
            onClick={scan}
            disabled={loading || contexte.trim().length < 12}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyse en cours…
              </>
            ) : (
              <>
                <BarChart3 className="h-4 w-4" />
                Scanner les opportunités
              </>
            )}
          </Button>
        </div>
      </aside>

      {/* Résultats */}
      <section>
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Opportunités profondes
            </h2>
            <p className="text-sm text-gray-500">
              3 niches ultra-spécialisées — prêtes à lancer dans le Studio
              Création
            </p>
          </div>
          {ideas && (
            <Badge variant="success">{ideas.length} idées détectées</Badge>
          )}
        </div>

        <AnimatePresence mode="wait">
          {loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="card-panel flex flex-col items-center justify-center py-24 text-center"
            >
              <div className="relative">
                <div className="absolute inset-0 animate-ping rounded-full bg-brand-purple/20" />
                <Compass className="relative h-12 w-12 text-brand-pink" />
              </div>
              <p className="mt-6 text-white">
                L&apos;équipe IA analyse tendances, psychologie et gaps…
              </p>
              <p className="mt-2 text-sm text-gray-500">
                Analyste · Psychologue · Copywriter
              </p>
            </motion.div>
          )}

          {!loading && !ideas && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="card-panel border-dashed py-20 text-center"
            >
              <Compass className="mx-auto h-10 w-10 text-gray-600" />
              <p className="mt-4 text-gray-400">
                Configurez le contexte et lancez le scan pour révéler des
                opportunités rentables.
              </p>
            </motion.div>
          )}

          {!loading && ideas && (
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid gap-6 lg:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2"
            >
              {ideas.map((idea, i) => (
                <OpportunityCard
                  key={idea.titre_hook}
                  idea={idea}
                  format={format}
                  index={i}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
    </div>
  );
}
