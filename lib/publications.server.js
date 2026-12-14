import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { publication } from "./publications";

export const published = cache(async (slug, part) => {
  if (slug && !/^story-[0-9]+$/.test(slug)) return null;
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.rpc("published_stories", {requested: slug, part});
  if (error) throw new Error("Could not load publications");
  if (part === "list") return data.map(publication);
  if (!data?.length) return null;
  return part === "photo" ? data[0] : publication(data[0]);
});
