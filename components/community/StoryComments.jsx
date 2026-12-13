"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import SignInModal from "./SignInModal";
import { useAdmin } from "@/contexts/AdminContext";
import ReportModal from "@/components/community/ReportModal";

export default function StoryComments({ slug }) {
  const { supabase, user, authReady } = useAuth();

  if (!authReady) {
    return <p>Loading comments...</p>;
  }

  return (
    <CommentContent
      key={`${slug}:${user?.id ?? "guest"}`}
      slug={slug}
      user={user}
      supabase={supabase}
    />
  );
}

function CommentContent({ slug, user, supabase }) {
  const [comments, setComments] = useState([]);
  const [draft, setDraft] = useState("");

  const [replyTo, setReplyTo] = useState(null);
  const [replyTop, setReplyTop] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [signInMessage, setSignInMessage] = useState("");
  const [reportTarget, setReportTarget] = useState(null);

  const { isAdmin } = useAdmin();
  const [status, setStatus] = useState("");

  const fetchComments = useCallback(async () => {
    const { data, error } = await supabase
      .from("comments")
      .select(
        "id,body,created_at,user_id,parent_id,profiles(display_name)"
      )
      .eq("story", slug)
      .order("created_at", { ascending: false })
      .limit(300);

    if (error) throw error;

    return data ?? [];
  }, [supabase, slug]);

  useEffect(() => {
    let active = true;

    fetchComments()
      .then((data) => {
        if (active) setComments(data);
      })
      .catch((error) => {
        if (active) setError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchComments]);

  function getName(comment) {
    return comment.profiles?.display_name || "Reader";
  }

  function formatDate(date) {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function startReply(comment) {
    if (!user) {
      setSignInMessage("Sign in to reply to comments.");
      return;
    }

    setReplyTo(comment.id);
    setReplyTop(comment.parent_id || comment.id);

    setReplyDraft(
      comment.parent_id
        ? `@${getName(comment)} `
        : ""
    );
  }

  function cancelReply() {
    setReplyTo(null);
    setReplyTop(null);
    setReplyDraft("");
  }

  async function postComment(isReply = false) {
    if (!user || busy) return;

    const body = (isReply ? replyDraft : draft).trim();

    if (!body) {
      setError("Write something first.");
      return;
    }

    if (body.length > 2000) {
      setError("Comments cannot exceed 2,000 characters.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      const payload = {
        story: slug,
        body,
      };

      if (isReply) {
        payload.parent_id = replyTop;
      }

      const { error } = await supabase
        .from("comments")
        .insert(payload);

      if (error) throw error;

      if (isReply) {
        cancelReply();
      } else {
        setDraft("");
      }

      setComments(await fetchComments());
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteComment(comment) {
    if (!user || busy) return;

    const isOwner = comment.user_id === user.id;

    if (!isOwner && !isAdmin) return;

    const confirmed = window.confirm(
        "Permanently delete this comment and all attached replies?"
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setStatus("");

    try {
        if (isAdmin && !isOwner) {
        const { error } = await supabase.rpc(
            "admin_delete_comment",
            {
            p_comment_id: comment.id,
            }
        );

        if (error) throw error;
        } else {
        const { data, error } = await supabase
            .from("comments")
            .delete()
            .eq("id", comment.id)
            .eq("story", slug)
            .eq("user_id", user.id)
            .select("id");

        if (error) throw error;

        if (!data?.length) {
            throw new Error(
            "The comment could not be deleted."
            );
        }
        }

        cancelReply();

        setComments(await fetchComments());

        setStatus("Comment deleted.");
    } catch (error) {
        setError(error.message);
    } finally {
        setBusy(false);
    }
  }

  async function reportComment(comment, reason = "") {
    if (!user || busy || !comment) return;

    if (comment.user_id === user.id) return;

    const cleanReason = reason.trim();

    if (cleanReason.length > 500) return;

    setBusy(true);
    setError("");
    setStatus("");

    try {
        const { error } = await supabase
        .from("comment_reports")
        .insert({
            comment_id: comment.id,
            reason: cleanReason || null,
        });

        if (error) {
        if (error.code === "23505") {
            setStatus(
            "You have already reported this comment."
            );

            setReportTarget(null);
            return;
        }

        throw error;
        }

        setStatus(
        "Thanks, we will review your report."
        );

        setReportTarget(null);
    } catch (error) {
        setError(error.message);
        setReportTarget(null);
    } finally {
        setBusy(false);
    }
  }

  function renderReplyBox() {
    return (
      <div className="composer replybox">
        <textarea
          maxLength={2000}
          placeholder="Write a reply..."
          aria-label="Write a reply"
          value={replyDraft}
          disabled={busy}
          onChange={(event) =>
            setReplyDraft(event.target.value)
          }
        />

        <div className="crow">
          <button
            type="button"
            className="linkbtn"
            disabled={busy}
            onClick={cancelReply}
          >
            Cancel
          </button>

          <span className="rx-note">
            {replyDraft.length} / 2000
          </span>

          <button
            type="button"
            disabled={busy || !replyDraft.trim()}
            onClick={() => postComment(true)}
          >
            Post reply
          </button>
        </div>
      </div>
    );
  }

  function renderComment(comment, isReply = false) {
    const isOwner =
        Boolean(user) && comment.user_id === user.id;

    const canDelete =
        Boolean(user) && (isOwner || isAdmin);

    const canReport =
        Boolean(user) && !isOwner;
    return (
      <div
        key={comment.id}
        className={`comment${isReply ? " reply" : ""}`}
      >
        <div className="chead">
          <span className="cname notranslate" translate="no">
            {getName(comment)}
          </span>

          <span>
            {formatDate(comment.created_at)}
          </span>

          <button
            type="button"
            className="linkbtn"
            disabled={busy}
            onClick={() => startReply(comment)}
          >
            Reply
          </button>
          {canDelete && (
            <button
                type="button"
                className="linkbtn"
                disabled={busy}
                onClick={() => deleteComment(comment)}
            >
                Delete
            </button>
            )}

            {canReport && (
            <button
                type="button"
                className="linkbtn"
                disabled={busy}
                onClick={() => setReportTarget(comment)}
            >
                Report
            </button>
            )}
        </div>

        <p className="cbody">{comment.body}</p>

        {replyTo === comment.id && renderReplyBox()}
      </div>
    );
  }

  const present = new Set(
    comments.map((comment) => comment.id)
  );

  const topComments = comments.filter(
    (comment) =>
      !comment.parent_id ||
      !present.has(comment.parent_id)
  );

  function getReplies(commentId) {
    return comments
      .filter(
        (comment) => comment.parent_id === commentId
      )
      .sort((a, b) =>
        String(a.created_at).localeCompare(
          String(b.created_at)
        )
      );
  }

  return (
    <div
      id="rx-comments"
      className="notranslate"
      translate="no"
    >
      <h3>
        {loading
          ? "Comments"
          : `Comments (${comments.length})`}
      </h3>

      {user ? (
        <div className="composer">
          <textarea
            maxLength={2000}
            placeholder="Share your thoughts on this story..."
            aria-label="Write a comment"
            value={draft}
            disabled={busy}
            onChange={(event) =>
              setDraft(event.target.value)
            }
          />

          <div className="crow">
            <span className="rx-note">
              {draft.length} / 2000
            </span>

            <button
              type="button"
              disabled={busy || !draft.trim()}
              onClick={() => postComment(false)}
            >
              Post comment
            </button>
          </div>
        </div>
      ) : (
        <p>
          <button
            type="button"
            className="linkbtn"
            onClick={() =>
              setSignInMessage(
                "Sign in to comment on stories."
              )
            }
          >
            Sign in
          </button>
          {" "}to join the conversation.
        </p>
      )}

      {error && (
        <p className="rx-note" role="alert">
          {error}
        </p>
      )}
      {status && (
        <p className="rx-note" role="status">
            {status}
        </p>
      )}

      {loading && <p>Loading comments...</p>}

      {!loading && !error && comments.length === 0 && (
        <p className="rx-note">
          No comments yet. Be the first to share your thoughts.
        </p>
      )}

      {topComments.map((comment) => {
        const replies = getReplies(comment.id);

        return (
          <div key={comment.id}>
            {renderComment(comment)}

            {replies.length > 0 && (
              <div className="replies">
                {replies.map((reply) =>
                  renderComment(reply, true)
                )}
              </div>
            )}
          </div>
        );
      })}

      {signInMessage && !user && (
        <SignInModal
          message={signInMessage}
          onClose={() => setSignInMessage("")}
        />
      )}
      {reportTarget && (
        <ReportModal
            busy={busy}
            onClose={() => setReportTarget(null)}
            onSubmit={(reason) =>
            reportComment(reportTarget, reason)
            }
        />
      )}
    </div>
  );
}