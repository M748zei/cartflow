import { getSessionUser } from "@/lib/auth/session";
import { LandingPage } from "@/components/landing/LandingPage";

export default async function HomePage() {
  const user = await getSessionUser();
  return <LandingPage isLoggedIn={!!user} />;
}
