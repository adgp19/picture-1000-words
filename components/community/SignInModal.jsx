"use client";

import { useState } from "react";
import { useDialogFocus } from "@/contexts/useDialogFocus";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/useTranslation";
import SiteLink from "@/components/SiteLink";

export default function SignInModal({
  onClose,
  message,
}) {
  const { signInWithGoogle } = useAuth();

  const {
    t,
    language,
    direction,
  } = useTranslation();

  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const dialogRef = useDialogFocus(onClose, true);

  async function handleGoogleSignIn() {
    setBusy(true);
    setStatus("signin.connecting");

    try {
      const { error } = await signInWithGoogle();

      if (error) throw error;
    } catch (error) {
      console.error(
        "Google sign-in failed:",
        error.message
      );

      setStatus("signin.error");
      setBusy(false);
    }
  }

  function renderAgreement() {
    const agreement = t("signin.agreement");

    return agreement
      .split(/(\{terms\}|\{privacy\})/g)
      .map((part, index) => {
        if (part === "{terms}") {
          return (
            <SiteLink
              key={index}
              href="/terms"
            >
              {t("signin.terms")}
            </SiteLink>
          );
        }

        if (part === "{privacy}") {
          return (
            <SiteLink
              key={index}
              href="/privacy"
            >
              {t("signin.privacy")}
            </SiteLink>
          );
        }

        return part;
      });
  }

  return (
    <div
      className="cmodal notranslate"
      translate="no"
      lang={language}
      dir={direction}
      onClick={(event) => {
        if (
          event.target === event.currentTarget
        ) {
          onClose();
        }
      }}
    >
      <div
        className="cbox"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-describedby="signin-description"
        aria-labelledby="signin-title"
      >
        <button
          className="cx"
          aria-label={t("common.close")}
          onClick={onClose}
        >
          ×
        </button>

        <h3 id="signin-title">
          {t("auth.signIn")}
        </h3>

        <p id="signin-description">
          {message || t("signin.message")}
        </p>

        <button
          className="wide"
          disabled={busy}
          onClick={handleGoogleSignIn}
        >
          {t("signin.google")}
        </button>

        <div
          className="cstatus"
          role="status"
        >
          {status ? t(status) : ""}
        </div>

        <p className="cstatus">
          {renderAgreement()}
        </p>
      </div>
    </div>
  );
}