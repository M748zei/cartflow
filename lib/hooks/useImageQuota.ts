"use client";

import { useCallback, useEffect, useState } from "react";

export interface QuotaState {
  dailyUsed: number;
  dailyLimit: number;
  hourlyUsed: number;
  hourlyLimit: number;
  allowed: boolean;
  reason?: string;
}

export function useImageQuota() {
  const [quota, setQuota] = useState<QuotaState | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/creation/quota");
      const data = await res.json();
      if (res.ok && data.quota) setQuota(data.quota);
    } catch {
      /* silencieux */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const remainingDaily =
    quota && quota.dailyLimit > 0
      ? Math.max(0, quota.dailyLimit - quota.dailyUsed)
      : null;
  const remainingHourly =
    quota && quota.hourlyLimit > 0
      ? Math.max(0, quota.hourlyLimit - quota.hourlyUsed)
      : null;

  return { quota, loading, refresh, remainingDaily, remainingHourly };
}
