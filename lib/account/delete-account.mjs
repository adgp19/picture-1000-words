function result(status, code) {
  return Response.json({ code }, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function deleteAccount(request, { createClient, createAdminClient, env }) {
  // Fail closed until the deletion schema and credentials are configured.
  if (env.ACCOUNT_DELETION_ENABLED !== "true" ||
      !env.SUPABASE_SERVICE_ROLE_KEY) {
    return result(503, "unavailable");
  }

  if (request.headers.get("origin") !== new URL(request.url).origin ||
      request.headers.get("sec-fetch-site") === "cross-site" ||
      request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return result(403, "forbidden");
  }

  try {
    const body = await request.json();
    if (!body || body.confirmation !== "DELETE" ||
        typeof body.expectedUserId !== "string" || Object.keys(body).length !== 2) {
      return result(400, "confirmation_required");
    }

    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return result(401, "unauthorized");
    if (user.id !== body.expectedUserId) return result(409, "account_changed");

    const admin = createAdminClient(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
    );

    // Hard deletion; never accept a target account ID from the request.
    const { error: deletionError } = await admin.auth.admin.deleteUser(user.id, false);
    if (deletionError) return result(500, "deletion_failed");

    // The account is gone even if clearing the local session fails.
    try { await supabase.auth.signOut({ scope: "local" }); } catch {}
    return result(200, "deleted");
  } catch {
    return result(500, "deletion_failed");
  }
}
