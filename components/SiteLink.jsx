"use client";

import Link from "next/link";
import { useLanguage } from "@/contexts/LanguageContext";

export default function SiteLink({
  href,
  children,
  prefetch,
  ...props
}) {
  const { language } = useLanguage();

  if (language !== "en") {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  }

  return (
    <Link href={href} prefetch={prefetch} {...props}>
      {children}
    </Link>
  );
}