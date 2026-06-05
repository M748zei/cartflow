"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Package,
  Rocket,
  BarChart3,
  Settings,
  PenTool,
  LogOut,
  Compass,
} from "lucide-react";
import { CartFlowLogo } from "@/components/brand/CartFlowLogo";

const radarNav = {
  href: "/idees",
  label: "Radar à Opportunités",
  icon: Compass,
};

const primaryNav = [
  { href: "/produits", label: "Mes Produits", icon: Package },
  { href: "/creation", label: "Studio Création", icon: PenTool },
  { href: "/studio", label: "Studio Marketing", icon: Rocket },
];

const secondaryNav = [
  { href: "/ventes", label: "Ventes & Sync", icon: BarChart3 },
  { href: "/parametres", label: "Paramètres", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const renderItem = (
    { href, label, icon: Icon }: (typeof primaryNav)[number],
  ) => {
    const active = pathname.startsWith(href);
    return (
      <Link
        key={href}
        href={href}
        className={`group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-300 ${
          active
            ? "bg-brand-gradient text-white shadow-glow"
            : "text-gray-400 hover:-translate-y-0.5 hover:bg-white/5 hover:text-white"
        }`}
      >
        <Icon
          className={`h-[18px] w-[18px] transition-transform duration-300 ${
            active ? "" : "group-hover:scale-110"
          }`}
        />
        {label}
      </Link>
    );
  };

  return (
    <aside className="sticky top-0 flex h-screen w-64 flex-col border-r border-white/5 bg-white/[0.02] px-4 py-7 backdrop-blur-xl">
      <div className="mb-10 px-2">
        <Link href="/produits">
          <CartFlowLogo size="md" />
        </Link>
        <p className="mt-2 px-1 text-xs text-gray-500">
          Laboratoire Marketing IA
        </p>
      </div>

      <nav className="flex flex-1 flex-col gap-2">
        {renderItem(radarNav)}
        <div className="my-1 border-t border-white/5" />
        {primaryNav.map(renderItem)}

        <div className="mt-auto flex flex-col gap-2 pt-4">
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-600">
            Avancé
          </p>
          {secondaryNav.map(renderItem)}
        </div>
      </nav>

      <button
        type="button"
        onClick={handleSignOut}
        className="mt-2 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm text-gray-500 transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/5 hover:text-gray-200"
      >
        <LogOut className="h-[18px] w-[18px]" />
        Déconnexion
      </button>
    </aside>
  );
}
