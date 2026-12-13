"use client";

import { useState } from "react";

import { useAuth } from "@/contexts/AuthContext";
import { useAdmin } from "@/contexts/AdminContext";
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

  const [showSignIn, setShowSignIn] = useState(false);

  if (!authReady || !adminReady) {
    return (
      <section
        id="admin"
        className="notranslate"
        translate="no"
      >
        <h2>Moderation dashboard</h2>
        <p>Checking administrator access...</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section
        id="admin"
        className="notranslate"
        translate="no"
      >
        <h2>Administrator sign in</h2>

        <p>
          Sign in with an administrator account
          to access this page.
        </p>

        <button
          className="react"
          onClick={() => setShowSignIn(true)}
        >
          Sign in
        </button>

        {showSignIn && (
          <SignInModal
            message="Sign in to access the moderation dashboard."
            onClose={() => setShowSignIn(false)}
          />
        )}
      </section>
    );
  }

  if (adminError) {
    return (
      <section
        id="admin"
        className="notranslate"
        translate="no"
      >
        <h2>Unable to verify access</h2>

        <p>
          Administrator permissions could not
          be verified. Please try again later.
        </p>

        <SiteLink href="/">
          Return to homepage
        </SiteLink>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section
        id="admin"
        className="notranslate"
        translate="no"
      >
        <h2>Access denied</h2>

        <p>
          You do not have permission to access
          the moderation dashboard.
        </p>

        <SiteLink href="/">
          Return to homepage
        </SiteLink>
      </section>
    );
  }

  return (
    <section
      id="admin"
      className="notranslate"
      translate="no"
    >
      <h2>Moderation dashboard</h2>

      <p className="admin-subtitle">
        Manage reported comments and review
        moderation history.
      </p>

      <ModerationPanel key={user.id} />
    </section>
  );
}