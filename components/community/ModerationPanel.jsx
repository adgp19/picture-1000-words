"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import { useAuth } from "@/contexts/AuthContext";
import { useAdmin } from "@/contexts/AdminContext";
import { useTranslation } from "@/contexts/useTranslation";
import { loadModerationData } from "@/lib/moderation";
import { useCatalog } from "@/contexts/useCatalog";
import SiteLink from "@/components/SiteLink";

export default function ModerationPanel() {
  const catalog = useCatalog();
  const findStory = id => catalog.find(entry => entry.file === id);
  const storyTitle = id => findStory(id)?.title ?? id;
  const { supabase } = useAuth();

  const {
    isAdmin,
    refreshAdmin,
  } = useAdmin();

  const {
    t,
    language,
    direction,
  } = useTranslation();

  const [reportedComments, setReportedComments] =
    useState([]);

  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState("pending");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState(null);
  const activeRef = useRef(false);
  const requestRef = useRef(0);
  const actionRef = useRef(false);
  const lifecycleRef = useRef(0);

  const numberFormat =
    new Intl.NumberFormat(language);

  const dateFormat =
    new Intl.DateTimeFormat(language, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });

  function formatDate(value) {
    return dateFormat.format(new Date(value));
  }

  function formatNumber(value) {
    return numberFormat.format(value);
  }

  
  const refresh = useCallback(async () => {
      if (!activeRef.current) return;

      const requestId = ++requestRef.current;

      function isCurrent() {
        return (
          activeRef.current &&
          requestId === requestRef.current
        );
      }

      setLoading(true);
      setError("");

      try {
        const allowed = await refreshAdmin();

        if (!isCurrent()) return;

        if (!allowed) {
          setReportedComments([]);
          setHistory([]);
          setError("admin.verifyError");
          return;
        }

        const data =
          await loadModerationData(supabase);

        if (!isCurrent()) return;

        setReportedComments(data.reportedComments);
        setHistory(data.history);
      } catch (error) {
        if (!isCurrent()) return;

        console.error(
          "Loading moderation data failed:",
          error?.message
        );

        setReportedComments([]);
        setHistory([]);
        setError("admin.loadError");

        if (error?.code === "42501") {
          await refreshAdmin();
        }
      } finally {
        if (isCurrent()) {
          setLoading(false);
        }
      }
    }, [supabase, refreshAdmin]);

    useEffect(() => {
      activeRef.current = true;
      lifecycleRef.current += 1;

      const initialRefresh = window.setTimeout(() => {
        refresh();
      }, 0);

      return () => {
        window.clearTimeout(initialRefresh);
        activeRef.current = false;
        requestRef.current += 1;
        lifecycleRef.current += 1;
        actionRef.current = false;
      };
    }, [refresh]);

    async function moderate(comment, action) {
      if (
        !isAdmin ||
        busy ||
        loading ||
        actionRef.current ||
        !activeRef.current
      ) {
        return;
      }

      if (
        action !== "deleted" &&
        action !== "dismissed"
      ) {
        return;
      }

      const deleting = action === "deleted";

      const message = t(
        deleting
          ? "comments.confirmDelete"
          : "admin.confirmDismiss"
      );

      if (!window.confirm(message)) return;

      actionRef.current = true;

      const lifecycleId = lifecycleRef.current;

      function isCurrent() {
        return (
          activeRef.current &&
          lifecycleId === lifecycleRef.current
        );
      }

      setBusy(true);
      setError("");
      setStatus(null);

      try {
        // Verify current administrator membership.
        const allowed = await refreshAdmin();

        if (!isCurrent()) return;

        if (!allowed) {
          setReportedComments([]);
          setHistory([]);
          setError("admin.verifyError");
          return;
        }

        const functionName = deleting
          ? "admin_delete_comment"
          : "dismiss_comment_reports";

        const { data, error } = await supabase.rpc(
          functionName,
          {
            p_comment_id: comment.id,
          }
        );

        if (error) throw error;

        if (!isCurrent()) return;

        setStatus({
          key: deleting
            ? "admin.deleteSuccess"
            : "admin.dismissSuccess",
          count: data,
        });

        await refresh();
      } catch (error) {
        if (!isCurrent()) return;

        console.error(
          "Moderation action failed:",
          error?.message
        );

        setError("admin.actionError");

        if (error?.code === "42501") {
          setReportedComments([]);
          setHistory([]);

          await refreshAdmin();
        }
      } finally {
        if (isCurrent()) {
          actionRef.current = false;
          setBusy(false);
        }
      }
    }

  const pendingCount = reportedComments.reduce(
    (total, comment) =>
      total + comment.reports.length,
    0
  );

  const dismissedCount = history.filter(
    item => item.action === "dismissed"
  ).length;

  const deletedCount = history.filter(
    item => item.action === "deleted"
  ).length;

  return (
    <div
      className="moderation-panel notranslate"
      translate="no"
      lang={language}
      dir={direction}
    >
      <div className="admin-stats">

        <div className="admin-stat">
          <strong>
            {formatNumber(pendingCount)}
          </strong>

          <span>{t("admin.pending")}</span>
        </div>

        <div className="admin-stat">
          <strong>
            {formatNumber(reportedComments.length)}
          </strong>

          <span>{t("admin.reported")}</span>
        </div>

        <div className="admin-stat">
          <strong>
            {formatNumber(dismissedCount)}
          </strong>

          <span>{t("admin.dismissals")}</span>
        </div>

        <div className="admin-stat">
          <strong>
            {formatNumber(deletedCount)}
          </strong>

          <span>{t("admin.deletions")}</span>
        </div>

      </div>

      <p className="rx-note">
        {t("admin.historyNote")}
      </p>

      <div className="admin-toolbar">

        <div className="admin-tabs">

          <button
            type="button"
            className={`react ${
              tab === "pending" ? "on" : ""
            }`}
            aria-pressed={tab === "pending"}
            onClick={() => setTab("pending")}
          >
            {t("admin.pending")}
          </button>

          <button
            type="button"
            className={`react ${
              tab === "history" ? "on" : ""
            }`}
            aria-pressed={tab === "history"}
            onClick={() => setTab("history")}
          >
            {t("admin.history")}
          </button>

        </div>

        <button
          type="button"
          className="react"
          onClick={refresh}
          disabled={loading || busy}
        >
          {t("admin.refresh")}
        </button>

      </div>

      {error && (
        <p className="admin-error" role="alert">
          {t(error)}
        </p>
      )}

      {status && (
        <p className="admin-status" role="status">
          {t(status.key, {
            count: formatNumber(status.count),
          })}
        </p>
      )}

      {loading ? (
        <p>{t("admin.loading")}</p>
      ) : tab === "pending" ? (

        <div className="admin-list">

          {reportedComments.length === 0 &&
            !error && (
              <div className="admin-empty">
                <h3>{t("admin.noPending")}</h3>
                <p>{t("admin.caughtUp")}</p>
              </div>
            )}

          {reportedComments.map(comment => (

            <article
              className="admin-card"
              key={comment.id}
            >

              <div className="admin-card-header">

                <h3 dir="auto">
                  {storyTitle(comment.story)}
                </h3>

                <span className="admin-report-count">
                  {t("admin.reportCount", {
                    count: formatNumber(
                      comment.reports.length
                    ),
                  })}
                </span>

              </div>

              <p className="admin-meta">
                <bdi>
                  {comment.author ||
                    t("comments.reader")}
                </bdi>

                {" · "}

                {formatDate(comment.createdAt)}

                {comment.parentId && (
                  <>
                    {" · "}
                    {t("comments.reply")}
                  </>
                )}
              </p>

              <div
                className="admin-comment"
                dir="auto"
              >
                {comment.body}
              </div>

              <h4>{t("admin.reports")}</h4>

              <div className="admin-reasons">

                {comment.reports.map(
                  (report, index) => (
                    <div
                      className="admin-reason"
                      key={index}
                    >
                      <p dir="auto">
                        {report.reason ||
                          t("admin.noReason")}
                      </p>

                      <small>
                        {formatDate(report.createdAt)}
                      </small>
                    </div>
                  )
                )}

              </div>

              <div className="admin-actions">

                <SiteLink
                  href={`/stories/${findStory(comment.story)?.slug ?? comment.story}`}
                  className="admin-link"
                >
                  {t("admin.viewStory")}
                </SiteLink>

                <button
                  type="button"
                  className="react"
                  disabled={busy || loading}
                  onClick={() =>
                    moderate(comment, "dismissed")
                  }
                >
                  {t("admin.dismiss")}
                </button>

                <button
                  type="button"
                  className="react admin-danger"
                  disabled={busy || loading}
                  onClick={() =>
                    moderate(comment, "deleted")
                  }
                >
                  {t("admin.delete")}
                </button>

              </div>

            </article>
          ))}

        </div>

      ) : (

        <div className="admin-list">

          {history.length === 0 && !error && (
            <div className="admin-empty">
              <h3>{t("admin.noHistory")}</h3>
              <p>{t("admin.historyEmpty")}</p>
            </div>
          )}

          {history.map(item => (

            <article
              className="admin-card"
              key={item.id}
            >

              <div className="admin-card-header">

                <h3 dir="auto">
                  {storyTitle(item.story)}
                </h3>

                <span
                  className={`admin-action-label ${item.action}`}
                >
                  {t(
                    item.action === "deleted"
                      ? "admin.deleted"
                      : "admin.dismissed"
                  )}
                </span>

              </div>

              <p className="admin-meta">
                {formatDate(item.created_at)}
              </p>

              <p>
                {t("admin.commentId", {
                  id: String(item.comment_id),
                })}
              </p>

              <p>
                {t("admin.cleared", {
                  count: formatNumber(
                    item.report_count
                  ),
                })}
              </p>

              <p className="admin-meta">
                {t("admin.administrator", {
                  id: `\u2066${item.admin_id}\u2069`,
                })}
              </p>

              <SiteLink
                href={`/stories/${findStory(item.story)?.slug ?? item.story}`}
              >
                {t("admin.viewStory")}
              </SiteLink>

            </article>

          ))}

        </div>

      )}

    </div>
  );
}
