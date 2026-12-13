import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

import { deleteAccount } from "@/lib/account/delete-account.mjs";

export async function POST(request) {
  return deleteAccount(request, { createClient, createAdminClient, env: process.env });
}
