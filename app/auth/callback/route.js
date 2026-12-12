import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  const cookieStore = await cookies();

  const savedPath = cookieStore.get(
    "auth_return_path"
  )?.value;

  let destination = new URL("/", origin);

  try {
    const next = decodeURIComponent(savedPath || "/");
    const target = new URL(next, origin);

    if (
      target.origin === origin &&
      !target.pathname.startsWith("/auth/")
    ) {
      destination = target;
    }
  } catch {
    // Fall back to the homepage.
  }

  if (code) {
    const supabase = await createClient();

    const { error } =
      await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      cookieStore.delete("auth_return_path");

      return NextResponse.redirect(destination);
    }

    console.error("Authentication error:", error.message);
  }

  return NextResponse.redirect(
    `${origin}/?auth_error=callback`
  );
}