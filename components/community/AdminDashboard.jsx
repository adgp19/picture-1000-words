"use client";

import { useState } from "react";

import { useAuth } from "@/contexts/AuthContext";
import { useAdmin } from "@/contexts/AdminContext";
import { useTranslation } from "@/contexts/useTranslation";

import { EditorialDesk } from "@/components/WriterDesk";
import ModerationPanel from "@/components/community/ModerationPanel";
import SignInModal from "@/components/community/SignInModal";
import SiteLink from "@/components/SiteLink";

export default function AdminDashboard() {
  const { user, authReady } = useAuth();

  const {
    isAdmin,
    adminReady,
    adminError,
  } = useAdmin();

  const {
    t,
    language,
    languageReady,
    direction,
  } = useTranslation();

  const [showSignIn, setShowSignIn] = useState(false);

  const sectionProps = {
    id: "admin",
    className: "notranslate",
    translate: "no",
    lang: language,
    dir: direction,
  };

  if (!languageReady) {
    return null;
  }

  if (!authReady || !adminReady) {
    return (
      <section {...sectionProps}>
        <h2>{t("admin.title")}</h2>
        <p>{t("admin.checking")}</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section {...sectionProps}>
        <h2>{t("admin.signIn")}</h2>

        <p>{t("admin.signInMessage")}</p>

        <button
          type="button"
          className="react"
          onClick={() => setShowSignIn(true)}
        >
          {t("auth.signIn")}
        </button>

        {showSignIn && (
          <SignInModal
            message={t("admin.signInMessage")}
            onClose={() => setShowSignIn(false)}
          />
        )}
      </section>
    );
  }

  if (adminError) {
    return (
      <section {...sectionProps}>
        <h2>{t("admin.verifyError")}</h2>

        <p>{t("admin.verifyMessage")}</p>

        <SiteLink href="/">
          {t("admin.home")}
        </SiteLink>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section {...sectionProps}>
        <h2>{t("admin.denied")}</h2>

        <p>{t("admin.deniedMessage")}</p>

        <SiteLink href="/">
          {t("admin.home")}
        </SiteLink>
      </section>
    );
  }

  return (
    <section {...sectionProps}>
      <h2>{t("admin.title")}</h2>

      <p className="admin-subtitle">
        {t("admin.subtitle")}
      </p>

      <EditorialDesk key={"desk-" + user.id} />
      <ModerationPanel key={user.id} />
    </section>
  );
}
