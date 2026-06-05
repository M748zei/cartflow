"use client";

import Link from "next/link";
import { Compass, PenTool, Package, Rocket, ChevronRight } from "lucide-react";
import {
  type StudioId,
  ideesUrl,
  creationUrl,
  produitsUrl,
  studioUrl,
} from "@/lib/navigation/studio-links";
import { cn } from "@/lib/utils";

const FLOW: {
  id: StudioId;
  label: string;
  short: string;
  icon: React.ComponentType<{ className?: string }>;
  href: (productId?: string) => string;
}[] = [
  { id: "radar", label: "Radar à Opportunités", short: "Radar", icon: Compass, href: () => ideesUrl() },
  { id: "creation", label: "Studio Création", short: "Création", icon: PenTool, href: () => creationUrl() },
  { id: "produits", label: "Mes Produits", short: "Produits", icon: Package, href: (id) => produitsUrl(id) },
  { id: "marketing", label: "Studio Marketing", short: "Marketing", icon: Rocket, href: (id) => studioUrl(id) },
];

export function StudioFlowBar({
  current,
  productId,
  className,
}: {
  current: StudioId;
  productId?: string;
  className?: string;
}) {
  return (
    <nav
      aria-label="Parcours studios"
      className={cn(
        "flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-2 backdrop-blur-md",
        className
      )}
    >
      {FLOW.map((step, i) => {
        const active = step.id === current;
        const Icon = step.icon;
        return (
          <div key={step.id} className="flex items-center gap-1">
            {i > 0 && (
              <ChevronRight className="mx-0.5 hidden h-3.5 w-3.5 text-gray-600 sm:block" />
            )}
            <Link
              href={step.href(productId)}
              title={step.label}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all sm:text-sm",
                active
                  ? "bg-brand-gradient text-white shadow-glow"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{step.short}</span>
              <span className="sm:hidden">{step.short.slice(0, 4)}</span>
            </Link>
          </div>
        );
      })}
    </nav>
  );
}
