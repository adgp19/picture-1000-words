import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { WriterDesk } from "@/components/WriterDesk";
import Link from "next/link";

export const metadata = { title: "Writer’s desk", robots: { index: false, follow: false } };

async function Gate() {
  const client = await createClient();
  const { data: { session } } = await client.auth.getSession();
  // The session only avoids an unnecessary RPC for guests. The database checks the actual role.
  const { data } = session ? await client.rpc("can_write") : { data: false };
  if (data !== true) return (
    <section className="desk">
      <h1>Writer’s desk</h1>
      <p>Sign in with a writer or administrator account to continue. An administrator can grant writer access.</p>
      <Link href="/">Return home</Link>
    </section>
  );
  return <WriterDesk />;
}

export default function WritePage() {
  return <Suspense fallback={<p>Checking writer access…</p>}><Gate /></Suspense>;
}
