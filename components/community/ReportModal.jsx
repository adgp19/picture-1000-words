"use client";

import { useState } from "react";
import { useDialogFocus } from "@/contexts/useDialogFocus";
import { useTranslation } from "@/contexts/useTranslation";

export default function ReportModal({
  onClose,
  onSubmit,
  busy,
}) {
  const {
    t,
    language,
    direction,
  } = useTranslation();

  const [reason, setReason] = useState("");
  const dialogRef = useDialogFocus(onClose, !busy);

  const numberFormat =
    new Intl.NumberFormat(language);

  function handleSubmit(event) {
    event.preventDefault();

    if (busy) return;

    onSubmit(reason.trim());
  }

  return (
    <div
      className="cmodal notranslate"
      translate="no"
      lang={language}
      dir={direction}
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        className="cbox"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-describedby="report-description"
        aria-labelledby="report-title"
        onClick={event =>
          event.stopPropagation()
        }
      >
        <button
          type="button"
          className="cx"
          aria-label={t("common.close")}
          disabled={busy}
          onClick={onClose}
        >
          ×
        </button>

        <h3 id="report-title">
          {t("report.title")}
        </h3>

        <p id="report-description">
          {t("report.description")}
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="report-reason">
            {t("report.reason")}
          </label>

          <textarea
            id="report-reason"
            className="report-reason"
            dir="auto"
            placeholder={t("report.placeholder")}
            maxLength={500}
            value={reason}
            disabled={busy}
            onChange={event =>
              setReason(event.target.value)
            }
          />

          <p className="rx-note">
            {t("common.characters", {
              count: numberFormat.format(
                reason.length
              ),
              max: numberFormat.format(500),
            })}
          </p>

          <p className="rx-note">
            {t("report.review")}
          </p>

          <button
            type="submit"
            className="wide"
            disabled={busy}
          >
            {busy
              ? t("report.submitting")
              : t("report.submit")}
          </button>

          <button
            type="button"
            className="wide"
            disabled={busy}
            onClick={onClose}
          >
            {t("common.cancel")}
          </button>
        </form>
      </div>
    </div>
  );
}