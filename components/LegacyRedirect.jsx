"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { legacySlugs } from "@/lib/stories";

export default function LegacyRedirect() {
  const router = useRouter();

  useEffect(() => {
    function redirectLegacyLink() {
      const hash = window.location.hash;

      if (hash === "#home") {
        router.replace("/");
        return;
      }

      if (hash === "#gallery") {
        router.replace("/gallery");
        return;
      }

      if (hash === "#profile") {
        router.replace("/profile");
        return;
      }

      const match = /^#entry-(\d+)$/.exec(hash);

      if (match) {
        const index = Number(match[1]) - 1;
        const entry = legacySlugs[index];

        if (entry) {
          router.replace(`/stories/${entry}`);
        }
      }
    }

    redirectLegacyLink();

    window.addEventListener(
      "hashchange",
      redirectLegacyLink
    );

    return () => {
      window.removeEventListener(
        "hashchange",
        redirectLegacyLink
      );
    };
  }, [router]);

  return null;
}