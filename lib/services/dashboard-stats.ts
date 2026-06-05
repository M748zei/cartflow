import { getDashboardStats as getStats } from "@/lib/data/repository";

export async function getDashboardStats(userId: string) {
  return getStats(userId);
}
