"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Zap,
  Users,
} from "lucide-react";
import { SmoothScroll } from "@/components/landing/SmoothScroll";
import { LandingNav } from "@/components/landing/LandingNav";
import { BentoFeatures } from "@/components/landing/BentoFeatures";
import { DashboardShowcase } from "@/components/landing/DashboardShowcase";
import { HeroFlowFallback } from "@/components/landing/HeroFlow3D";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  useIsMobile,
  usePrefersReducedMotion,
} from "@/lib/hooks/useMediaQuery";

const HeroFlow3D = dynamic(
  () => import("@/components/landing/HeroFlow3D").then((m) => m.HeroFlow3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[min(68vh,520px)] min-h-[300px] w-full items-center justify-center">
        <div className="h-32 w-32 animate-pulse rounded-full bg-brand-gradient opacity-25 blur-3xl" />
      </div>
    ),
  }
);

const STEPS = [
  {
    n: "01",
    title: "Scannez les opportunités",
    desc: "Le Radar IA détecte 3 niches rentables depuis une simple observation de marché.",
  },
  {
    n: "02",
    title: "Créez le produit",
    desc: "Lancez en un clic vers le Studio — E-book, Formation ou Template pré-rempli.",
  },
  {
    n: "03",
    title: "Vendez sur Chariow",
    desc: "Synchronisez votre boutique, optimisez et diffusez vos campagnes marketing.",
  },
];

const TRUST = [
  "Vendeurs Chariow",
  "Créateurs digitaux",
  "Coachs en ligne",
  "Agences marketing",
];

function HeroSection({ isLoggedIn }: { isLoggedIn: boolean }) {
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();
  const show3D = !isMobile && !reducedMotion;

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 80, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 80, damping: 20 });

  const textX = useTransform(springX, [-0.5, 0.5], [-16, 16]);
  const textY = useTransform(springY, [-0.5, 0.5], [-8, 8]);
  const glowX = useTransform(springX, [-0.5, 0.5], [-40, 40]);
  const glowY = useTransform(springY, [-0.5, 0.5], [-30, 30]);

  const onMouseMove = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (reducedMotion || isMobile) return;
      const rect = e.currentTarget.getBoundingClientRect();
      mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
      mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
    },
    [mouseX, mouseY, reducedMotion, isMobile]
  );

  return (
    <section
      className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden pt-24 pb-16 sm:pt-28"
      onMouseMove={onMouseMove}
    >
      {/* Ambient halos with parallax */}
      <motion.div
        style={{ x: glowX, y: glowY }}
        className="pointer-events-none absolute inset-0"
        aria-hidden
      >
        <div className="absolute -left-32 top-20 h-[480px] w-[480px] rounded-full bg-brand-purple/25 blur-[130px]" />
        <div className="absolute -right-32 top-1/3 h-[400px] w-[400px] rounded-full bg-brand-pink/20 blur-[110px]" />
        <div className="absolute bottom-0 left-1/4 h-[320px] w-[640px] rounded-full bg-brand-orange/10 blur-[90px]" />
      </motion.div>

      {/* Grid texture */}
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]"
        aria-hidden
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-center text-center">
          <motion.div
            style={{ x: textX, y: textY }}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-4xl"
          >
            <Badge variant="default" className="mb-6">
              <Zap className="h-3.5 w-3.5" />
              Beta · Radar à Opportunités + Growth OS Chariow
            </Badge>

            <h1 className="text-[clamp(2.25rem,6vw,4.5rem)] font-bold leading-[1.05] tracking-tight text-white">
              Synchronisez votre boutique{" "}
              <span className="gradient-text">Chariow</span>
              <br className="hidden sm:block" />
              et multipliez vos{" "}
              <span className="gradient-text">ventes</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-gray-400 sm:text-lg">
              Détectez des niches ultra-rentables avec le Radar IA, créez votre
              produit digital et multipliez vos ventes Chariow — sans code, sans
              SaaS à développer.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              {isLoggedIn ? (
                <Button size="lg" className="w-full sm:w-auto" asChild>
                  <Link href="/produits">
                    Ouvrir mon tableau de bord
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button size="lg" className="w-full sm:w-auto" asChild>
                    <Link href="/register">
                      Créer mon laboratoire
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="lg"
                    className="w-full sm:w-auto"
                    asChild
                  >
                    <Link href="/login">J&apos;ai déjà un compte</Link>
                  </Button>
                </>
              )}
            </div>
          </motion.div>

          {/* 3D Hero */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="relative mt-10 w-full sm:mt-14"
          >
            {show3D ? <HeroFlow3D /> : <HeroFlowFallback />}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function TrustStrip() {
  return (
    <section className="border-y border-white/5 bg-white/[0.02] py-8 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-4 sm:px-6">
        <span className="flex items-center gap-2 text-xs text-gray-500">
          <Users className="h-3.5 w-3.5" />
          Conçu pour
        </span>
        {TRUST.map((t) => (
          <span
            key={t}
            className="text-sm font-medium text-gray-400 transition-colors hover:text-white"
          >
            {t}
          </span>
        ))}
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center"
        >
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            De l&apos;idée à la vente en{" "}
            <span className="gradient-text">3 étapes</span>
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-gray-400">
            Radar → Studio Création → Boutique Chariow. La chaîne complète.
          </p>
        </motion.div>

        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <motion.div
              key={s.n}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12 }}
              className="landing-glass-panel group relative overflow-hidden rounded-3xl p-8"
            >
              <span className="text-6xl font-bold text-white/[0.06] transition-colors group-hover:text-brand-purple/20">
                {s.n}
              </span>
              <h3 className="mt-2 text-lg font-semibold text-white">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-400">
                {s.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCTA() {
  return (
    <section className="relative pb-24 sm:pb-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="landing-glass-panel relative overflow-hidden rounded-[2rem] px-6 py-16 text-center sm:px-12"
        >
          <div className="pointer-events-none absolute inset-0 bg-brand-gradient opacity-[0.05]" />
          <div className="relative">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Prêt à booster vos ventes Chariow ?
            </h2>
            <p className="mx-auto mt-4 max-w-md text-gray-400">
              Liez votre boutique une seule fois. L&apos;IA fait le reste.
            </p>
            <Button size="lg" className="mt-8 gap-2" asChild>
              <Link href="/register">
                <CheckCircle2 className="h-5 w-5" />
                Démarrer maintenant — c&apos;est gratuit
              </Link>
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function LandingFooter() {
  return (
    <footer className="border-t border-white/10 px-4 py-10 text-center sm:px-6">
      <p className="text-xs text-gray-600">
        CartFlow · Marketing & Growth OS · Chariow sellers
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-6 text-xs text-gray-500">
        <Link href="/login" className="hover:text-white">
          Connexion
        </Link>
        <Link href="/register" className="hover:text-white">
          Inscription
        </Link>
      </div>
    </footer>
  );
}

export function LandingPage({ isLoggedIn = false }: { isLoggedIn?: boolean }) {
  return (
    <SmoothScroll>
      <div className="relative min-h-screen overflow-x-hidden bg-abyss">
        <LandingNav isLoggedIn={isLoggedIn} />
        <main>
          <HeroSection isLoggedIn={isLoggedIn} />
          <TrustStrip />
          <BentoFeatures />
          <DashboardShowcase />
          <HowItWorks />
          <FinalCTA />
        </main>
        <LandingFooter />
      </div>
    </SmoothScroll>
  );
}
