"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  TrendingUp,
  Package,
  Sparkles,
  ArrowUpRight,
  Circle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

const PRODUCTS = [
  { name: "Formation Instagram", score: 92, price: "29 000 F" },
  { name: "E-book Marketing", score: 78, price: "12 500 F" },
  { name: "Template Canva Pro", score: 85, price: "8 000 F" },
];

function ScoreBar({ score }: { score: number }) {
  const color =
    score >= 85 ? "bg-emerald" : score >= 70 ? "bg-gold" : "bg-brand-orange";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
        <motion.div
          className={`h-full rounded-full ${color}`}
          initial={{ width: 0 }}
          whileInView={{ width: `${score}%` }}
          viewport={{ once: true }}
          transition={{ duration: 1, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <span className="font-mono text-xs text-gray-400">{score}</span>
    </div>
  );
}

export function DashboardShowcase() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], [80, -80]);
  const rotateX = useTransform(scrollYProgress, [0, 0.5, 1], [8, 0, -4]);
  const scale = useTransform(scrollYProgress, [0, 0.4, 1], [0.92, 1, 0.96]);
  const opacity = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [0.4, 1, 1, 0.6]);

  return (
    <section id="dashboard" ref={ref} className="relative overflow-hidden py-24 sm:py-32">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-purple/10 blur-[120px]" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6 }}
          >
            <Badge variant="gradient" className="mb-4">
              <Sparkles className="h-3 w-3" />
              Interface premium
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Un cockpit{" "}
              <span className="gradient-text">taillé pour vendre</span>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-gray-400 sm:text-lg">
              Visualisez vos produits, scores de conversion et recommandations IA
              dans une interface glassmorphism pensée pour la vitesse.
            </p>

            <ul className="mt-8 space-y-4">
              {[
                "Scores de conversion en temps réel",
                "Audit IA sur chaque fiche produit",
                "Actions recommandées en un clic",
              ].map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-gray-300">
                  <Circle className="h-2 w-2 fill-brand-pink text-brand-pink" />
                  {item}
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            style={{ y, rotateX, scale, opacity, transformPerspective: 1200 }}
            className="relative"
          >
            <div className="absolute -inset-4 rounded-[2rem] bg-brand-gradient opacity-[0.07] blur-2xl" />
            <div className="relative overflow-hidden rounded-[1.75rem] border border-white/15 bg-white/[0.04] p-2 shadow-glow backdrop-blur-xl">
              <div className="overflow-hidden rounded-[1.25rem] border border-white/10 bg-abyss">
                {/* Chrome */}
                <div className="flex items-center justify-between border-b border-white/10 bg-panel/80 px-4 py-3 backdrop-blur">
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 w-2.5 rounded-full bg-brand-purple/80" />
                    <div className="h-2.5 w-2.5 rounded-full bg-brand-pink/80" />
                    <div className="h-2.5 w-2.5 rounded-full bg-brand-orange/80" />
                  </div>
                  <span className="text-xs text-gray-500">cartflow.app/produits</span>
                </div>

                {/* Stats row */}
                <div className="grid grid-cols-3 gap-3 border-b border-white/10 p-4">
                  {[
                    { label: "Produits", value: "24", icon: Package },
                    { label: "Score moy.", value: "84", icon: TrendingUp },
                    { label: "À optimiser", value: "3", icon: Sparkles },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="rounded-xl border border-white/10 bg-white/[0.03] p-3"
                    >
                      <s.icon className="h-4 w-4 text-brand-pink" />
                      <p className="mt-2 font-mono text-lg font-semibold text-white">
                        {s.value}
                      </p>
                      <p className="text-[10px] text-gray-500">{s.label}</p>
                    </div>
                  ))}
                </div>

                {/* Product list */}
                <div className="space-y-2 p-4">
                  {PRODUCTS.map((p, i) => (
                    <motion.div
                      key={p.name}
                      initial={{ opacity: 0, x: 20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.2 + i * 0.12 }}
                      className="flex items-center gap-3 rounded-xl border border-white/10 bg-panel/50 p-3 backdrop-blur"
                    >
                      <div className="h-10 w-10 shrink-0 rounded-lg bg-brand-gradient opacity-80" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">
                          {p.name}
                        </p>
                        <ScoreBar score={p.score} />
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-xs text-emerald">{p.price}</p>
                        <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-gray-500" />
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
