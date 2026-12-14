"use client";

import { useState } from "react";

import { useAuth } from "@/contexts/AuthContext";
import { useAdmin } from "@/contexts/AdminContext";
import { useTranslation } from "@/contexts/useTranslation";

import SignInModal from "./SignInModal";
import SiteLink from "@/components/SiteLink";

export default function AuthBar() {
  const {
    user,
    authReady,
    signOut,
  } = useAuth();

  const {
    isAdmin,
    canWrite,
    adminReady,
  } = useAdmin();

  const {
    t,
    language,
    languageReady,
    direction,
  } = useTranslation();

  const [showModal, setShowModal] =
    useState(false);

  const [busy, setBusy] =
    useState(false);

  async function handleSignOut() {
    setBusy(true);

    try {
      const { error } = await signOut();

      if (error) throw error;
    } catch (error) {
      console.error(
        "Sign out failed:",
        error.message
      );

      window.alert(
        t("auth.signOutError")
      );
    } finally {
      setBusy(false);
    }
  }

  if (!languageReady) {
    return null;
  }

  if (!authReady) {
    return (
      <div
        id="authbar"
        className="authbar notranslate"
        translate="no"
        lang={language}
        dir={direction}
      >
        <button disabled>
          {t("auth.loading")}
        </button>
      </div>
    );
  }

  return (
    <>
      <div
        id="authbar"
        className="authbar notranslate"
        translate="no"
        lang={language}
        dir={direction}
      >
        {user ? (
          <>
            <SiteLink href="/profile">
              {t("auth.myProfile")}
            </SiteLink>

            {canWrite && <SiteLink href="/write">Write</SiteLink>}
            {adminReady && isAdmin && (
              <SiteLink href="/admin">
                {t("auth.admin")}
              </SiteLink>
            )}

            <button
              disabled={busy}
              onClick={handleSignOut}
            >
              {busy
                ? t("auth.signingOut")
                : t("auth.signOut")}
            </button>
          </>
        ) : (
          <button
            onClick={() => setShowModal(true)}
          >
            {t("auth.signIn")}
          </button>
        )}
      </div>

      {showModal && !user && (
        <SignInModal
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  );
}
