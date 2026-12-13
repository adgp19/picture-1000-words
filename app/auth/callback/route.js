import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

function getSafeDestination(savedPath, origin) {
  const fallback = new URL("/", origin);

  if (
    typeof savedPath !== "string" ||
    !savedPath.startsWith("/") ||
    savedPath.startsWith("//") ||
    savedPath.includes("\\")
  ) {
    return fallback;
  }

  try {
    const target = new URL(savedPath, origin);

    if (target.origin !== origin) {
      return fallback;
    }

    if (
      target.pathname === "/auth" ||
      target.pathname.startsWith("/auth/")
    ) {
      return fallback;
    }

    return target;
  } catch {
    return fallback;
  }
}

function redirectWithoutCache(destination) {
  const response = NextResponse.redirect(destination);

  response.headers.set(
    "Cache-Control",
    "no-store, max-age=0"
  );

  response.cookies.delete("auth_return_path");

  return response;
}

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);

  const code = searchParams.get("code");

  const cookieStore = await cookies();

  const savedPath = cookieStore.get(
    "auth_return_path"
  )?.value;

  const destination = getSafeDestination(
    savedPath,
    origin
  );

  if (code) {
    try {
      const supabase = await createClient();

      const { error } =
        await supabase.auth.exchangeCodeForSession(code);

      if (!error) {
        return redirectWithoutCache(destination);
      }

      console.error(
        "Authentication error:",
        error.message
      );
    } catch (error) {
      console.error(
        "Authentication callback failed:",
        error.message
      );
    }
  }

  return redirectWithoutCache(
    new URL("/?auth_error=callback", origin)
  );
}