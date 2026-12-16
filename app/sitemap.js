import { connection } from "next/server";
import { published } from "@/lib/publications.server";


const origin = "https://www.pictureonethousandwords.com";

export default async function sitemap() {
  await connection();
  const stories = await published("", "list");
  return [
    ...["/", "/gallery", "/privacy", "/terms"].map(path => ({ url: origin + path })),
    ...stories.map(entry => ({ url: origin + "/stories/" + (entry.slug ?? entry.file) })),
  ];
}
