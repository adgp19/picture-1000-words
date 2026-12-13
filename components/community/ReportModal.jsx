"use client";

import { useState } from "react";

export default function ReportModal({
  onClose,
  onSubmit,
  busy,
}) {
  const [reason, setReason] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    if (busy) return;

    onSubmit(reason.trim());
  }

  return (
    <div
      className="cmodal notranslate"
      translate="no"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        className="cbox"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="cx"
          aria-label="Close"
          disabled={busy}
          onClick={onClose}
        >
          ×
        </button>

        <h3 id="report-title">
          Report comment
        </h3>

        <p>
          Report this comment if you believe it
          violates our community standards.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="report-reason">
            Reason (optional)
          </label>

          <textarea
            id="report-reason"
            className="report-reason"
            placeholder="Tell us why you are reporting this comment..."
            maxLength={500}
            value={reason}
            disabled={busy}
            onChange={(event) =>
              setReason(event.target.value)
            }
          />

          <p className="rx-note">
            {reason.length} / 500 characters
          </p>

          <p className="rx-note">
            Reports are reviewed by an administrator.
            Reporting does not automatically remove
            a comment.
          </p>

          <button
            type="submit"
            className="wide"
            disabled={busy}
          >
            {busy ? "Submitting..." : "Submit report"}
          </button>

          <button
            type="button"
            className="wide"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>
        </form>
      </div>
    </div>
  );
}