"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

export function useGalleryStats() {
  const { supabase, user, authReady } = useAuth();
  const userId = user?.id ?? null;

  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!authReady) return;

    let active = true;

    async function loadStats() {
      try {
        const statsRequest = supabase.rpc("story_stats");

        const likesRequest = userId
          ? supabase
              .from("likes")
              .select("story")
              .eq("user_id", userId)
          : Promise.resolve({
              data: [],
              error: null,
            });

        const [statsResult, likesResult] =
          await Promise.all([
            statsRequest,
            likesRequest,
          ]);

        if (statsResult.error) throw statsResult.error;
        if (likesResult.error) throw likesResult.error;

        const stats = {};

        for (const row of statsResult.data ?? []) {
          stats[row.story] = {
            likes: Number(row.likes ?? 0),
            avg:
              row.rating_avg == null
                ? null
                : Number(row.rating_avg),
            count: Number(row.rating_count ?? 0),
            comments: Number(row.comments ?? 0),
          };
        }

        const likedStories = new Set(
          (likesResult.data ?? []).map(
            (row) => row.story
          )
        );

        if (active) {
          setResult({
            userId,
            stats,
            likedStories,
            error: "",
          });
        }
      } catch (error) {
        if (active) {
          setResult({
            userId,
            stats: {},
            likedStories: new Set(),
            error: error.message,
          });
        }
      }
    }

    loadStats();

    window.addEventListener("pageshow", loadStats);

    return () => {
      active = false;
      window.removeEventListener("pageshow", loadStats);
    };
  }, [supabase, userId, authReady]);

  const current =
    authReady && result?.userId === userId
      ? result
      : null;

  return {
    stats: current?.stats ?? {},
    likedStories: current?.likedStories ?? new Set(),
    loading: !current,
    error: current?.error ?? "",
  };
}