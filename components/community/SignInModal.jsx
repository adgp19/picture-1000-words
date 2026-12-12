"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import SiteLink from "@/components/SiteLink";

export default function SignInModal({
  onClose,
  message,
}) {
  const { signInWithGoogle } = useAuth();

  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleGoogleSignIn() {
    setBusy(true);
    setStatus("Connecting to Google...");

    try {
      const { error } = await signInWithGoogle();

      if (error) {
        setStatus(error.message);
        setBusy(false);
      }
    } catch (error) {
      setStatus(error.message);
      setBusy(false);
    }
  }

  return (
    <div
      className="cmodal notranslate"
      translate="no"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="cbox"
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-title"
      >
        <button
          className="cx"
          aria-label="Close"
          onClick={onClose}
        >
          ×
        </button>

        <h3 id="signin-title">Sign in</h3>

        <p>
          {message ||
            "Sign in to like and rate stories, comment, and keep a profile."}
        </p>

        <button
          className="wide"
          disabled={busy}
          onClick={handleGoogleSignIn}
        >
          Continue with Google
        </button>

        <div className="cstatus" role="status">
          {status}
        </div>

        <p className="cstatus">
          By signing in you agree to the{" "}
          <SiteLink href="/terms">Terms</SiteLink>
          {" "}and{" "}
          <SiteLink href="/privacy">
            Privacy Policy
          </SiteLink>
          .
        </p>
      </div>
    </div>
  );
}