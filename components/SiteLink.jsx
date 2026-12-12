"use client";

import Link from "next/link";
import { useLanguage } from "@/contexts/LanguageContext";

export default function SiteLink({
  href,
  children,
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
    <Link href={href} {...props}>
      {children}
    </Link>
  );
}