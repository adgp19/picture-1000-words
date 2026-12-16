"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { fixtures, offline } from "@/lib/fixtures";
import { publicationCatalog } from "@/lib/publications";

export function useCatalog(initial = fixtures) {
  const [catalog, setCatalog] = useState(initial);
  const { supabase } = useAuth();
  useEffect(() => {
    if (offline) return;
    let active = true;
    async function refresh() {
      const { data } = await supabase.rpc("library_stories");
      if (active && Array.isArray(data)) setCatalog(publicationCatalog(data));
    }
    if (!initial.length) refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("publication", refresh);
    return () => { active = false; window.removeEventListener("focus", refresh); window.removeEventListener("publication", refresh); };
  }, [supabase,initial]);
  return catalog;
}
