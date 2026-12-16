import { fixtures, offline } from "./fixtures";
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { publication, publicationCatalog } from "./publications";

export const published = cache(async (slug, part) => {
  if (part === "photo") slug = slug.replace(/-v\d+$/, "");
  if (offline) {
    if (part === "list") return fixtures;
    const item = fixtures.find(row => row.file === slug);
    if (!item || part !== "photo") return item;
    const {default: sharp} = await import("sharp");
    return sharp({create:{width:item.width,height:item.height,channels:3,background:"#738263"}}).jpeg().toBuffer();
  }
  let entry;
  if (part === "story") {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
    const catalog = await published("", "list");
    entry = catalog.find(item => item.slug === slug || item.file === slug);
    if (!entry) return null;
  }
  if (part === "photo" && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.rpc("library_stories", {requested: entry?.file ?? slug, part});
  if (error) throw new Error("Could not load publications");
  if (part === "list") return publicationCatalog(data);
  if (!data?.length) return null;
  if (part !== "photo") return { ...publication(data[0]), slug: entry.slug };
  const photo = data[0];
  if (!photo) return null;
  // A newly approved submission may still be awaiting its verified Storage copy.
  if (!photo.startsWith("photos/")) return Buffer.from(photo, "base64");
  const result = await client.storage.from("story-photos").download(photo);
  if (result.error) throw new Error("Could not load published photograph");
  return new Uint8Array(await result.data.arrayBuffer());
});
