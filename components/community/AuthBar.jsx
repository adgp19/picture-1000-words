"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import SignInModal from "./SignInModal";
import SiteLink from "@/components/SiteLink";

export default function AuthBar() {
  const { user, authReady, signOut } = useAuth();

  const [showModal, setShowModal] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSignOut() {
    setBusy(true);

    try {
      const { error } = await signOut();

      if (error) {
        window.alert(error.message);
      }
    } catch (error) {
      window.alert(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (!authReady) {
    return (
        <div
        id="authbar"
        className="authbar notranslate"
        translate="no"
        >
        <button disabled>Loading account...</button>
        </div>
    );
    }

  return (
    <>
      <div
        id="authbar"
        className="authbar notranslate"
        translate="no"
      >
        {user ? (
          <>
            <SiteLink href="/profile">
              My profile
            </SiteLink>

            <button
              disabled={busy}
              onClick={handleSignOut}
            >
              Sign out
            </button>
          </>
        ) : (
          <button onClick={() => setShowModal(true)}>
            Sign in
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