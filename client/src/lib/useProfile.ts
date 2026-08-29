import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api";
import type { Profile } from "./types";

export interface RankTier {
  name: string;
  minRating: number;
  maxRating: number;
  color: string;
  badgeClass: string;
  iconName: string;
}

export const RANK_TIERS: RankTier[] = [
  { name: "Novice", minRating: 0, maxRating: 1099, color: "#94a3b8", badgeClass: "badge-purple", iconName: "Shield" },
  { name: "Apprentice", minRating: 1100, maxRating: 1299, color: "#38bdf8", badgeClass: "badge-cyan", iconName: "Zap" },
  { name: "Scholar", minRating: 1300, maxRating: 1499, color: "#34d399", badgeClass: "badge-green", iconName: "Sparkles" },
  { name: "Veteran", minRating: 1500, maxRating: 1799, color: "#fbbf24", badgeClass: "badge-amber", iconName: "Flame" },
  { name: "Master", minRating: 1800, maxRating: 2099, color: "#f43f5e", badgeClass: "badge-red", iconName: "Crown" },
  { name: "Grandmaster", minRating: 2100, maxRating: 9999, color: "#c084fc", badgeClass: "badge-purple", iconName: "Trophy" },
];

export function getRankTier(rating: number): RankTier {
  return (
    RANK_TIERS.find((t) => rating >= t.minRating && rating <= t.maxRating) ||
    RANK_TIERS[0]
  );
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    try {
      const data = await api.get<Profile>("/api/me");
      setProfile(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    api
      .get<Profile>("/api/me")
      .then((data) => {
        if (!ignore) {
          setProfile(data);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError((err as Error).message);
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  const updateUsername = useCallback(
    async (newUsername: string) => {
      if (!profile) return;
      const previous = profile;
      setUpdating(true);
      setError(null);
      // Optimistic update
      setProfile({ ...previous, username: newUsername });

      try {
        const updated = await api.patch<Profile>("/api/me", { username: newUsername });
        setProfile(updated);
        return { success: true };
      } catch (err) {
        // Rollback
        setProfile(previous);
        const msg = (err as Error).message;
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setUpdating(false);
      }
    },
    [profile]
  );

  const rankTier = useMemo(() => {
    if (!profile) return RANK_TIERS[0];
    return getRankTier(profile.rating);
  }, [profile]);

  const tierProgress = useMemo(() => {
    if (!profile) return 0;
    const tier = rankTier;
    if (tier.maxRating >= 9999) return 100;
    const span = tier.maxRating - tier.minRating;
    const progress = ((profile.rating - tier.minRating) / span) * 100;
    return Math.min(Math.max(Math.round(progress), 0), 100);
  }, [profile, rankTier]);

  return {
    profile,
    loading,
    updating,
    error,
    rankTier,
    tierProgress,
    refetch: fetchProfile,
    updateUsername,
  };
}
