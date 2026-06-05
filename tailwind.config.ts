import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Fond "deep purple" qui respire la propreté
        abyss: "#0B0914",
        panel: "#13101F",
        "border-subtle": "#241B33",
        // Accents vibrants (Creative Studio)
        brand: {
          purple: "#7C3AED",
          pink: "#EC4899",
          orange: "#F97316",
        },
        // Conservés pour la sémantique (argent, succès, alertes)
        emerald: {
          DEFAULT: "#10b981",
          hover: "#059669",
        },
        gold: "#fbbf24",
      },
      fontFamily: {
        sans: ["var(--font-outfit)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        soft: "0 8px 30px rgba(0, 0, 0, 0.25)",
        glow: "0 0 20px rgba(124, 58, 237, 0.35)",
        "glow-pink": "0 0 24px rgba(236, 72, 153, 0.30)",
        // rétro-compat
        "glow-emerald": "0 0 40px -8px rgba(16, 185, 129, 0.25)",
        "glow-gold": "0 0 40px -8px rgba(251, 191, 36, 0.2)",
      },
      borderRadius: {
        card: "1.5rem",
      },
      backgroundImage: {
        "brand-gradient":
          "linear-gradient(135deg, #7C3AED 0%, #EC4899 55%, #F97316 100%)",
      },
      keyframes: {
        "gradient-shift": {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-12px)" },
        },
      },
      animation: {
        "gradient-shift": "gradient-shift 6s ease infinite",
        float: "float 8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
