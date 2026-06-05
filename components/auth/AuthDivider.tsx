export function AuthDivider({ label = "ou" }: { label?: string }) {
  return (
    <div className="relative my-6">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-white/10" />
      </div>
      <div className="relative flex justify-center text-xs uppercase tracking-wide">
        <span className="bg-abyss px-3 text-gray-500">{label}</span>
      </div>
    </div>
  );
}
