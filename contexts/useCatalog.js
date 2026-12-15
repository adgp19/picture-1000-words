"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { ENTRIES } from "@/lib/stories";
import { publicationCatalog } from "@/lib/publications";

export function useCatalog() {
  const [catalog, setCatalog] = useState(ENTRIES);
  const { supabase } = useAuth();
  useEffect(() => {
    let active = true;
    async function refresh() {
      const { data } = await supabase.rpc("published_stories");
      if (active && Array.isArray(data)) setCatalog([...ENTRIES, ...publicationCatalog(data)]);
    }
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("publication", refresh);
    return () => { active = false; window.removeEventListener("focus", refresh); window.removeEventListener("publication", refresh); };
  }, [supabase]);
  return catalog;
}
