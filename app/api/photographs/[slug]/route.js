import { published } from "@/lib/publications.server";

export async function GET(request, { params }) {
  const { slug } = await params;
  const photo = await published(slug, "photo");
  if (!photo) return new Response(null, {status:404});
  return new Response(Buffer.from(photo, "base64"), {headers: {
    "Content-Type": "image/jpeg",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Cache-Control": "public, max-age=86400"
  }});
}
