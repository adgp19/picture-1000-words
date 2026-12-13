import { ENTRIES } from "@/lib/stories";

const origin = "https://www.pictureonethousandwords.com";

export default function sitemap() {
  return [
    ...["/", "/gallery", "/privacy", "/terms"].map(path => ({ url: origin + path })),
    ...ENTRIES.map(entry => ({ url: origin + "/stories/" + entry.file })),
  ];
}
