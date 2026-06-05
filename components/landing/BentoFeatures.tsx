"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  PenTool,
  Rocket,
  Package,
  Wand2,
  Sparkles,
  BarChart3,
  ImageIcon,
  Zap,
  Compass,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const BENTO = [
  {
    id: "radar",
    span: "md:col-span-2",
    icon: Compass,
    badge: "Nouveau",
    title: "Radar à Opportunités",
    desc: "Étude de marché IA en profondeur — 3 niches ultra-rentables (E-book, Formation, Template) détectées depuis une simple observation.",
    gradient: "from-brand-purple/25 via-brand-pink/15 to-brand-orange/10",
    accent: "text-brand-pink",
    wide: true,
    href: "/idees",
  },
  {
    id: "products",
    span: "md:col-span-2 md:row-span-2",
    icon: Package,
    badge: "Core",
    title: "Mes Produits",
    desc: "Import Chariow instantané, audit IA de conversion et score coloré sur chaque fiche produit.",
    gradient: "from-brand-purple/20 via-brand-pink/10 to-transparent",
    accent: "text-brand-purple",
  },
  {
    id: "creation",
    span: "md:col-span-1",
    icon: PenTool,
    badge: "Studio",
    title: "Studio Création",
    desc: "E-books, formations et templates générés de A à Z.",
    gradient: "from-brand-pink/20 to-transparent",
    accent: "text-brand-pink",
  },
  {
    id: "marketing",
    span: "md:col-span-1",
    icon: Rocket,
    badge: "Growth",
    title: "Studio Marketing",
    desc: "Campagnes multi-canal prêtes à publier.",
    gradient: "from-brand-orange/20 to-transparent",
    accent: "text-brand-orange",
  },
  {
    id: "workshop",
    span: "md:col-span-1",
    icon: Wand2,
    badge: "IA",
    title: "Atelier Produit",
    desc: "Réécriture, visuels et offres irrésistibles.",
    gradient: "from-emerald/15 to-transparent",
    accent: "text-emerald",
  },
  {
    id: "images",
    span: "md:col-span-1",
    icon: ImageIcon,
    badge: "Visuels",
    title: "Génération d'images",
    desc: "Couvertures et visuels produit en un clic.",
    gradient: "from-brand-pink/15 to-brand-purple/10",
    accent: "text-brand-pink",
  },
  {
    id: "analytics",
    span: "md:col-span-2",
    icon: BarChart3,
    badge: "Insights",
    title: "Pilotage des ventes",
    desc: "Tableau de bord unifié : produits, ventes, scores de conversion et recommandations IA pour maximiser chaque euro.",
    gradient: "from-brand-purple/15 via-transparent to-brand-orange/10",
    accent: "text-emerald",
    wide: true,
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.08,
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
};

export function BentoFeatures() {
  return (
    <section id="features" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-2xl text-center"
        >
          <Badge variant="default" className="mb-4">
            <Sparkles className="h-3 w-3" />
            Beta · Générateur de business IA
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Trouvez, créez et{" "}
            <span className="gradient-text">vendez des niches rentables</span>
          </h2>
          <p className="mt-4 text-base text-gray-400 sm:text-lg">
            Du radar d&apos;opportunités au studio de création — une chaîne
            complète pour lancer des produits digitaux ultra-ciblés sur Chariow.
          </p>
        </motion.div>

        <div className="mt-16 grid auto-rows-[minmax(180px,auto)] grid-cols-1 gap-4 md:grid-cols-4">
          {BENTO.map((item, i) => (
            <motion.div
              key={item.id}
              custom={i}
              variants={fadeUp}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-40px" }}
              className={cn("group", item.span)}
            >
              <Card
                className={cn(
                  "relative h-full overflow-hidden border-white/10 transition-all duration-500 hover:-translate-y-1 hover:border-white/20 hover:shadow-glow",
                  "href" in item && item.href && "cursor-pointer"
                )}
              >
                <div
                  className={cn(
                    "pointer-events-none absolute inset-0 bg-gradient-to-br opacity-60 transition-opacity group-hover:opacity-100",
                    item.gradient
                  )}
                />
                <CardContent className="relative flex h-full flex-col p-6 sm:p-7">
                  {"href" in item && item.href ? (
                    <Link href={item.href} className="absolute inset-0 z-10 rounded-3xl" aria-label={item.title} />
                  ) : null}
                  <div className="flex items-start justify-between">
                    <div
                      className={cn(
                        "flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 backdrop-blur",
                        item.accent
                      )}
                    >
                      <item.icon className="h-5 w-5" />
                    </div>
                    <Badge variant="muted">{item.badge}</Badge>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-white sm:text-xl">
                    {item.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-400">
                    {item.desc}
                  </p>
                  {item.wide && (
                    <div className="mt-5 flex flex-wrap gap-3">
                      {(item.id === "radar"
                        ? ["Niches IA", "Market Gap", "Score radar", "→ Studio Création"]
                        : ["Sync Chariow", "Audit IA", "Campagnes", "Visuels"]
                      ).map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-gray-300"
                        >
                          <Zap className="h-3 w-3 text-brand-pink" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
