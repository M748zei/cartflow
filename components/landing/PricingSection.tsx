"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const PLANS = [
  {
    id: "starter",
    name: "Starter",
    price: "0",
    period: "Gratuit à vie",
    desc: "Pour découvrir CartFlow et lancer votre premier produit.",
    cta: "Commencer gratuitement",
    href: "/register",
    featured: false,
    features: [
      "Import boutique Chariow",
      "Jusqu'à 10 produits",
      "Audit IA basique",
      "5 générations d'images / jour",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    price: "9 900",
    period: "FCFA / mois",
    desc: "Pour les vendeurs sérieux qui veulent scaler leurs revenus.",
    cta: "Démarrer l'essai Pro",
    href: "/register?plan=pro",
    featured: true,
    features: [
      "Produits illimités",
      "Studios Création & Marketing",
      "Campagnes multi-canal complètes",
      "Génération d'images illimitée",
      "Support prioritaire",
    ],
  },
  {
    id: "team",
    name: "Team",
    price: "24 900",
    period: "FCFA / mois",
    desc: "Pour les agences et équipes marketing.",
    cta: "Contacter l'équipe",
    href: "/register?plan=team",
    featured: false,
    features: [
      "Tout Pro inclus",
      "5 membres d'équipe",
      "Multi-boutiques",
      "API & webhooks avancés",
      "Onboarding dédié",
    ],
  },
];

export function PricingSection() {
  return (
    <section id="pricing" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mx-auto max-w-2xl text-center"
        >
          <Badge variant="default" className="mb-4">
            Tarification simple
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Investissez dans{" "}
            <span className="gradient-text">votre croissance</span>
          </h2>
          <p className="mt-4 text-gray-400">
            Commencez gratuitement. Passez Pro quand vous êtes prêt à accélérer.
          </p>
        </motion.div>

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {PLANS.map((plan, i) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
            >
              <Card
                className={cn(
                  "relative h-full overflow-hidden transition-all duration-500 hover:-translate-y-1",
                  plan.featured
                    ? "border-brand-pink/40 shadow-glow-pink"
                    : "border-white/10 hover:border-white/20"
                )}
              >
                {plan.featured && (
                  <div className="absolute inset-x-0 top-0 h-px bg-brand-gradient" />
                )}
                {plan.featured && (
                  <div className="absolute right-4 top-4">
                    <Badge variant="gradient">
                      <Sparkles className="h-3 w-3" />
                      Populaire
                    </Badge>
                  </div>
                )}
                <CardHeader className="pb-2">
                  <CardTitle>{plan.name}</CardTitle>
                  <CardDescription>{plan.desc}</CardDescription>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-bold tracking-tight text-white">
                      {plan.price === "0" ? "Gratuit" : plan.price}
                    </span>
                    {plan.price !== "0" && (
                      <span className="text-sm text-gray-500">{plan.period}</span>
                    )}
                  </div>
                  {plan.price === "0" && (
                    <p className="text-xs text-gray-500">{plan.period}</p>
                  )}
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {plan.features.map((f) => (
                      <li
                        key={f}
                        className="flex items-start gap-2.5 text-sm text-gray-300"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Button
                    variant={plan.featured ? "default" : "glass"}
                    className="mt-8 w-full"
                    asChild
                  >
                    <Link href={plan.href}>{plan.cta}</Link>
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
