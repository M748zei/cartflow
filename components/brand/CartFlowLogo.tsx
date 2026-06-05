const SIZES = { sm: 32, md: 40, lg: 48 } as const;

function cx(...parts: (string | false | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

type Size = keyof typeof SIZES | number;

function resolveSize(size: Size): number {
  return typeof size === "number" ? size : SIZES[size];
}

/** Symbole CartFlow : panier stylisé + flux de croissance */
export function CartFlowMark({
  size = "md",
  className,
}: {
  size?: Size;
  className?: string;
}) {
  const px = resolveSize(size);
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cx("shrink-0", className)}
      aria-hidden
    >
      <defs>
        <linearGradient id="cf-bg" x1="0" y1="0" x2="48" y2="48">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="55%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
        <linearGradient id="cf-flow" x1="8" y1="36" x2="40" y2="8">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>
        <filter id="cf-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect width="48" height="48" rx="14" fill="url(#cf-bg)" />
      {/* Flux de croissance */}
      <path
        d="M10 32 C18 28 22 18 30 14 C34 12 38 10 40 8"
        stroke="url(#cf-flow)"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
        filter="url(#cf-glow)"
      />
      <circle cx="40" cy="8" r="2.5" fill="white" />
      {/* Panier minimaliste */}
      <path
        d="M14 20 L34 20 L32 34 C32 35.1 31.1 36 30 36 H18 C16.9 36 16 35.1 16 34 L14 20 Z"
        fill="white"
        fillOpacity="0.95"
      />
      <path
        d="M12 20 L36 20"
        stroke="white"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M20 20 V16 C20 13.8 21.8 12 24 12 C26.2 12 28 13.8 28 16 V20"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      {/* Roues */}
      <circle cx="20" cy="38" r="2" fill="white" fillOpacity="0.9" />
      <circle cx="28" cy="38" r="2" fill="white" fillOpacity="0.9" />
    </svg>
  );
}

export function CartFlowLogo({
  size = "md",
  showWordmark = true,
  wordmarkClassName,
  className,
}: {
  size?: Size;
  showWordmark?: boolean;
  wordmarkClassName?: string;
  className?: string;
}) {
  const px = resolveSize(size);
  return (
    <div className={cx("inline-flex items-center gap-2.5", className)}>
      <CartFlowMark size={px} />
      {showWordmark && (
        <span
          className={cx(
            "font-bold tracking-tight text-white",
            px >= 44 ? "text-xl" : px >= 36 ? "text-lg" : "text-base",
            wordmarkClassName
          )}
        >
          Cart<span className="gradient-text">Flow</span>
        </span>
      )}
    </div>
  );
}
