"use client";

import Link from "next/link";
import { Compass, PenTool, Rocket, Package } from "lucide-react";
import {
  ideesUrl,
  creationUrl,
  produitsUrl,
  studioUrl,
} from "@/lib/navigation/studio-links";

export function StudioBridgeActions({
  productId,
  productTitle,
  compact = false,
}: {
  productId?: string;
  productTitle?: string;
  compact?: boolean;
}) {
  const items = [
    {
      href: ideesUrl(),
      label: "Radar idées",
      icon: Compass,
      variant: "ghost" as const,
    },
    {
      href: creationUrl(
        productTitle
          ? { title: productTitle, subject: `Variante ou suite de : ${productTitle}` }
          : undefined
      ),
      label: "Nouveau produit",
      icon: PenTool,
      variant: "ghost" as const,
    },
    ...(productId
      ? [
          {
            href: produitsUrl(productId),
            label: "Voir fiche",
            icon: Package,
            variant: "ghost" as const,
          },
          {
            href: studioUrl(productId, "Lancement de produit"),
            label: "Campagne complète",
            icon: Rocket,
            variant: "primary" as const,
          },
        ]
      : []),
  ];

  return (
    <div
      className={
        compact
          ? "flex flex-wrap gap-2"
          : "mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-4"
      }
    >
      {items.map((item) => (
        <Link
          key={item.label}
          href={item.href}
          className={
            item.variant === "primary"
              ? "btn-primary gap-1.5 px-3 py-2 text-xs"
              : "btn-ghost gap-1.5 px-3 py-2 text-xs"
          }
        >
          <item.icon className="h-3.5 w-3.5" />
          {item.label}
        </Link>
      ))}
    </div>
  );
}
