"use client";

import { useRef, useState } from "react";
import { useTranslation } from "@/contexts/useTranslation";

export default function DeleteAccount({ supabase, userId }) {
  const { t } = useTranslation();
  const dialog = useRef(null);
  const trigger = useRef(null);
  const pending = useRef(false);
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function open() {
    setConfirmation("");
    setError("");
    dialog.current.showModal();
  }

  async function remove(event) {
    event.preventDefault();
    if (pending.current || confirmation !== "DELETE") return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation, expectedUserId: userId }),
        credentials: "same-origin",
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || result.code !== "deleted") {
        setError(response.status === 503 ? "profile.deleteUnavailable" : "profile.deleteError");
        return;
      }
      try { await supabase.auth.signOut({ scope: "local" }); } catch {}
      window.location.replace("/");
    } catch {
      setError("profile.deleteError");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" ref={trigger} onClick={open} className="account-delete-button">
        {t("profile.deleteAccount")}
      </button>
      <dialog ref={dialog} aria-labelledby="delete-account-title"
        onCancel={event => { if (pending.current) event.preventDefault(); }}
        onClose={() => trigger.current?.focus()}>
        <form onSubmit={remove}>
          <h3 id="delete-account-title">{t("profile.deleteAccount")}</h3>
          <p>{t("profile.deleteWarning")}</p>
          <label htmlFor="delete-account-confirmation">{t("profile.deleteConfirm")}</label>
          <input id="delete-account-confirmation" value={confirmation}
            onChange={event => setConfirmation(event.target.value)}
            disabled={busy} autoComplete="off" dir="ltr" />
          {error && <p role="alert">{t(error)}</p>}
          <p>
            <button type="button" disabled={busy} onClick={() => dialog.current.close()}>
              {t("profile.deleteCancel")}
            </button>{" "}
            <button type="submit" className="account-delete-button" disabled={busy || confirmation !== "DELETE"}>
              {t(busy ? "profile.deleting" : "profile.deletePermanent")}
            </button>
          </p>
        </form>
      </dialog>
    </>
  );
}
