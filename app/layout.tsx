import type { Metadata } from "next";
import { Outfit, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CartFlow — Laboratoire Marketing IA pour vendeurs Chariow",
  description:
    "Créez des produits digitaux, générez des campagnes IA et optimisez vos fiches Chariow. Le Marketing & Growth OS premium pour e-commerçants.",
  openGraph: {
    title: "CartFlow — Marketing & Growth OS",
    description:
      "Studio IA, campagnes multi-canal et optimisation Chariow en un seul outil.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="dark">
      <body
        className={`${outfit.variable} ${jetbrainsMono.variable} min-h-screen font-sans`}
      >
        {children}
      </body>
    </html>
  );
}
