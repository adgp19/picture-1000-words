"use client";

import {
  useState,
  useEffect,
  useCallback,
} from "react";

import { useAuth } from "@/contexts/AuthContext";
import { loadModerationData } from "@/lib/moderation";
import { getStory } from "@/lib/stories";
import SiteLink from "@/components/SiteLink";

function formatDate(value) {
  return new Date(value).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function storyTitle(slug) {
  return getStory(slug)?.title ?? slug;
}

export default function ModerationPanel() {
  const { supabase } = useAuth();

  const [reportedComments, setReportedComments] = useState([]);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState("pending");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await loadModerationData(supabase);

      setReportedComments(data.reportedComments);
      setHistory(data.history);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function moderate(comment, action) {
    if (busy || loading) return;

    const deleting = action === "deleted";

    const message = deleting
      ? "Permanently delete this comment and all attached replies?"
      : "Dismiss all current reports for this comment? The comment will remain visible.";

    if (!window.confirm(message)) return;

    setBusy(true);
    setError("");
    setStatus("");

    try {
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

      setStatus(
        deleting
          ? `Comment deleted. ${data} report(s) cleared.`
          : `${data} report(s) dismissed.`
      );

      await refresh();
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  const pendingCount = reportedComments.reduce(
    (total, comment) => total + comment.reports.length,
    0
  );

  const dismissedCount = history.filter(
    (item) => item.action === "dismissed"
  ).length;

  const deletedCount = history.filter(
    (item) => item.action === "deleted"
  ).length;

  return (
    <div className="moderation-panel">

      <div className="admin-stats">

        <div className="admin-stat">
          <strong>{pendingCount}</strong>
          <span>Pending reports</span>
        </div>

        <div className="admin-stat">
          <strong>{reportedComments.length}</strong>
          <span>Reported comments</span>
        </div>

        <div className="admin-stat">
          <strong>{dismissedCount}</strong>
          <span>Dismissal actions*</span>
        </div>

        <div className="admin-stat">
          <strong>{deletedCount}</strong>
          <span>Deletion actions*</span>
        </div>

      </div>

      <p className="rx-note">
        *Based on the latest 100 moderation actions.
      </p>

      <div className="admin-toolbar">

        <div className="admin-tabs">

          <button
            className={`react ${tab === "pending" ? "on" : ""}`}
            aria-pressed={tab === "pending"}
            onClick={() => setTab("pending")}
          >
            Pending reports
          </button>

          <button
            className={`react ${tab === "history" ? "on" : ""}`}
            aria-pressed={tab === "history"}
            onClick={() => setTab("history")}
          >
            Moderation history
          </button>

        </div>

        <button
          className="react"
          onClick={refresh}
          disabled={loading || busy}
        >
          Refresh
        </button>

      </div>

      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}

      {status && (
        <p className="admin-status" role="status">
          {status}
        </p>
      )}

      {loading ? (
        <p>Loading moderation data...</p>
      ) : tab === "pending" ? (

        <div className="admin-list">

          {reportedComments.length === 0 && !error && (
            <div className="admin-empty">
              <h3>No pending reports</h3>
              <p>You're all caught up.</p>
            </div>
          )}

          {reportedComments.map((comment) => (

            <article
              className="admin-card"
              key={comment.id}
            >

              <div className="admin-card-header">

                <h3>{storyTitle(comment.story)}</h3>

                <span className="admin-report-count">
                  {comment.reports.length}{" "}
                  {comment.reports.length === 1
                    ? "report"
                    : "reports"}
                </span>

              </div>

              <p className="admin-meta">
                {comment.author} ·{" "}
                {formatDate(comment.createdAt)}
                {comment.parentId && " · Reply"}
              </p>

              <div className="admin-comment">
                {comment.body}
              </div>

              <h4>Reports</h4>

              <div className="admin-reasons">

                {comment.reports.map((report, index) => (
                  <div
                    className="admin-reason"
                    key={index}
                  >
                    <p>
                      {report.reason || "No reason provided."}
                    </p>

                    <small>
                      {formatDate(report.createdAt)}
                    </small>
                  </div>
                ))}

              </div>

              <div className="admin-actions">

                <SiteLink
                  href={`/stories/${comment.story}`}
                  className="admin-link"
                >
                  View story
                </SiteLink>

                <button
                  className="react"
                  disabled={busy || loading}
                  onClick={() =>
                    moderate(comment, "dismissed")
                  }
                >
                  Dismiss reports
                </button>

                <button
                  className="react admin-danger"
                  disabled={busy || loading}
                  onClick={() =>
                    moderate(comment, "deleted")
                  }
                >
                  Delete comment
                </button>

              </div>

            </article>
          ))}

        </div>

      ) : (

        <div className="admin-list">

          {history.length === 0 && !error && (
            <div className="admin-empty">
              <h3>No moderation history</h3>
              <p>
                Completed moderation actions will appear here.
              </p>
            </div>
          )}

          {history.map((item) => (

            <article
              className="admin-card"
              key={item.id}
            >

              <div className="admin-card-header">

                <h3>{storyTitle(item.story)}</h3>

                <span
                  className={`admin-action-label ${item.action}`}
                >
                  {item.action === "deleted"
                    ? "Comment deleted"
                    : "Reports dismissed"}
                </span>

              </div>

              <p className="admin-meta">
                {formatDate(item.created_at)}
              </p>

              <p>
                Comment #{item.comment_id}
              </p>

              <p>
                Reports cleared: {item.report_count}
              </p>

              <p className="admin-meta">
                Administrator: {item.admin_id}
              </p>

              <SiteLink href={`/stories/${item.story}`}>
                View story
              </SiteLink>

            </article>

          ))}

        </div>

      )}

    </div>
  );
}