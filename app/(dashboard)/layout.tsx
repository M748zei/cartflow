import { Sidebar } from "@/components/layout/Sidebar";
import { LocalModeBanner } from "@/components/layout/LocalModeBanner";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen overflow-hidden bg-abyss">
      {/* Halos lumineux d'ambiance — vivant et joyeux, sans gêner la lecture */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-brand-purple/20 blur-3xl" />
        <div className="absolute -right-32 top-1/4 h-[28rem] w-[28rem] rounded-full bg-brand-pink/15 blur-3xl" />
        <div className="absolute bottom-[-10rem] left-1/3 h-[26rem] w-[26rem] rounded-full bg-brand-orange/10 blur-3xl" />
      </div>

      <div className="relative z-10 flex w-full">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-8 lg:p-10">
          <LocalModeBanner />
          {children}
        </main>
      </div>
    </div>
  );
}
