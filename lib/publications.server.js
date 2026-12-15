import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { publication, publicationCatalog } from "./publications";

export const published = cache(async (slug, part) => {
  let entry;
  if (part === "story") {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
    const catalog = await published("", "list");
    entry = catalog.find(item => item.slug === slug || item.file === slug);
    if (!entry) return null;
  }
  if (part === "photo" && !/^story-[0-9]+$/.test(slug)) return null;
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.rpc("published_stories", {requested: entry?.file ?? slug, part});
  if (error) throw new Error("Could not load publications");
  if (part === "list") return publicationCatalog(data);
  if (!data?.length) return null;
  return part === "photo" ? data[0] : { ...publication(data[0]), slug: entry.slug };
});
