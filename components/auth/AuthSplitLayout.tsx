"use client";

import { motion } from "framer-motion";
import { CartFlowLogo } from "@/components/brand/CartFlowLogo";

export function AuthSplitLayout({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex min-h-screen">
      <div className="relative hidden w-1/2 overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="absolute inset-0 bg-gradient-to-br from-abyss via-panel to-abyss" />
        <motion.div
          className="absolute -left-20 top-1/4 h-72 w-72 rounded-full bg-brand-purple/25 blur-3xl"
          animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.1, 1] }}
          transition={{ duration: 8, repeat: Infinity }}
        />
        <motion.div
          className="absolute -right-10 bottom-1/4 h-64 w-64 rounded-full bg-brand-pink/20 blur-3xl"
          animate={{ opacity: [0.2, 0.5, 0.2] }}
          transition={{ duration: 10, repeat: Infinity, delay: 1 }}
        />

        <div className="relative z-10">
          <CartFlowLogo size="lg" />
        </div>

        <div className="relative z-10 max-w-md">
          <h2 className="text-3xl font-semibold leading-tight text-white">
            Votre laboratoire marketing IA pour Chariow
          </h2>
          <p className="mt-4 text-gray-400">
            Créez, optimisez et vendez — synchronisation boutique, studios IA et
            campagnes complètes en un seul outil.
          </p>
        </div>

        <p className="relative z-10 text-xs text-gray-600">
          Marketing & Growth OS · Chariow sellers
        </p>
      </div>

      <div className="flex w-full flex-col justify-center px-8 py-12 lg:w-1/2 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <CartFlowLogo size="md" />
          </div>
          <h1 className="text-2xl font-semibold text-white">{title}</h1>
          <p className="mt-2 text-sm text-gray-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
