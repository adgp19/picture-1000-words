"use client";

import { censor, hasLink } from "@/lib/community-filter.mjs";

import {
  useEffect,
  useState,
  useCallback,
} from "react";

import { useAuth } from "@/contexts/AuthContext";
import { useAdmin } from "@/contexts/AdminContext";
import { useTranslation } from "@/contexts/useTranslation";

import SignInModal from "./SignInModal";
import ReportModal from "./ReportModal";

export default function StoryComments({ slug }) {
  const {
    supabase,
    user,
    authReady,
  } = useAuth();

  const {
    t,
    language,
    direction,
  } = useTranslation();

  if (!authReady) {
    return (
      <p
        className="notranslate"
        translate="no"
        lang={language}
        dir={direction}
      >
        {t("comments.loading")}
      </p>
    );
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
  const {
    t,
    language,
    direction,
  } = useTranslation();

  const {
    isAdmin,
    refreshAdmin,
  } = useAdmin();

  const [comments, setComments] = useState([]);
  const [draft, setDraft] = useState("");

  const [replyTo, setReplyTo] = useState(null);
  const [replyTop, setReplyTop] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const [signInMessage, setSignInMessage] =
    useState("");

  const [reportTarget, setReportTarget] =
    useState(null);

  const numberFormat =
    new Intl.NumberFormat(language);

  const dateFormat =
    new Intl.DateTimeFormat(language, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

  const fetchComments = useCallback(async () => {
    const { data, error } = await supabase
      .from("comments")
      .select(
        "id,body,created_at,user_id,parent_id,profiles(display_name)"
      )
      .eq("story", slug)
      .order("created_at", {
        ascending: false,
      })
      .limit(300);

    if (error) throw error;

    return data ?? [];
  }, [supabase, slug]);

  useEffect(() => {
    let active = true;

    fetchComments()
      .then(data => {
        if (active) setComments(data);
      })
      .catch(error => {
        if (active) {
          console.error(
            "Loading comments failed:",
            error.message
          );

          setError("comments.loadError");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchComments]);

  function getName(comment) {
    return (
      censor(comment.profiles?.display_name || "") ||
      t("comments.reader")
    );
  }

  function formatDate(date) {
    return dateFormat.format(new Date(date));
  }

  function formatCounter(value) {
    return t("common.characters", {
      count: numberFormat.format(value.length),
      max: numberFormat.format(2000),
    });
  }

  function startReply(comment) {
    if (!user) {
      setSignInMessage(
        "comments.signInReply"
      );
      return;
    }

    setReplyTo(comment.id);

    setReplyTop(
      comment.parent_id || comment.id
    );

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

    const body = (
      isReply ? replyDraft : draft
    ).trim();

    setStatus("");

    if (!body) {
      setError("comments.required");
      return;
    }

    if (hasLink(body)) {
      setError("common.noLinks");
      return;
    }

    if (body.length > 2000) {
      setError("comments.tooLong");
      return;
    }

    setBusy(true);
    setError("");

    try {
      const payload = {
        story: slug,
        body: censor(body),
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
      console.error(
        "Posting comment failed:",
        error.message
      );

      setError(error.message === "community_links_not_allowed" ? "common.noLinks" : "comments.postError");
    } finally {
      setBusy(false);
    }
  }

  async function deleteComment(comment) {
    if (!user || busy) return;

    const isOwner =
      comment.user_id === user.id;

    if (!isOwner && !isAdmin) return;

    const confirmed = window.confirm(
      t("comments.confirmDelete")
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setStatus("");

    try {
      if (isAdmin && !isOwner) {
        const allowed = await refreshAdmin();

        if (!allowed) {
          setError("comments.deleteError");
          return;
        }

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

      setStatus("comments.deleted");
    } catch (error) {
      console.error(
        "Deleting comment failed:",
        error?.message
      );

      if (
        !isOwner &&
        error?.code === "42501"
      ) {
        await refreshAdmin();
      }

      setError("comments.deleteError");
    } finally {
      setBusy(false);
    }
  }

  async function reportComment(
    comment,
    reason = ""
  ) {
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
          setStatus("report.duplicate");
          setReportTarget(null);
          return;
        }

        throw error;
      }

      setStatus("report.success");
      setReportTarget(null);
    } catch (error) {
      console.error(
        "Reporting comment failed:",
        error.message
      );

      setError("report.error");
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
          dir="auto"
          placeholder={t(
            "comments.replyPlaceholder"
          )}
          aria-label={t(
            "comments.replyPlaceholder"
          )}
          value={replyDraft}
          disabled={busy}
          onChange={event =>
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
            {t("common.cancel")}
          </button>

          <span className="rx-note">
            {formatCounter(replyDraft)}
          </span>

          <button
            type="button"
            disabled={
              busy || !replyDraft.trim()
            }
            onClick={() => postComment(true)}
          >
            {t("comments.postReply")}
          </button>
        </div>
      </div>
    );
  }

  function renderComment(
    comment,
    isReply = false
  ) {
    const isOwner =
      Boolean(user) &&
      comment.user_id === user.id;

    const canDelete =
      Boolean(user) &&
      (isOwner || isAdmin);

    const canReport =
      Boolean(user) && !isOwner;

    return (
      <div
        key={comment.id}
        className={`comment${
          isReply ? " reply" : ""
        }`}
      >
        <div className="chead">
          <span
            className="cname notranslate"
            translate="no"
          >
            <bdi>{getName(comment)}</bdi>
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
            {t("comments.reply")}
          </button>

          {canDelete && (
            <button
              type="button"
              className="linkbtn"
              disabled={busy}
              onClick={() =>
                deleteComment(comment)
              }
            >
              {t("common.delete")}
            </button>
          )}

          {canReport && (
            <button
              type="button"
              className="linkbtn"
              disabled={busy}
              onClick={() =>
                setReportTarget(comment)
              }
            >
              {t("report.action")}
            </button>
          )}
        </div>

        <p className="cbody" dir="auto">
          {censor(comment.body)}
        </p>

        {replyTo === comment.id &&
          renderReplyBox()}
      </div>
    );
  }

  const present = new Set(
    comments.map(comment => comment.id)
  );

  const topComments = comments.filter(
    comment =>
      !comment.parent_id ||
      !present.has(comment.parent_id)
  );

  function getReplies(commentId) {
    return comments
      .filter(
        comment =>
          comment.parent_id === commentId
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
      lang={language}
      dir={direction}
    >
      <h3>
        {t("comments.title")}

        {!loading &&
          ` (${numberFormat.format(
            comments.length
          )})`}
      </h3>

      {user ? (
        <div className="composer">
          <textarea
            maxLength={2000}
            dir="auto"
            placeholder={t(
              "comments.placeholder"
            )}
            aria-label={t("comments.write")}
            value={draft}
            disabled={busy}
            onChange={event =>
              setDraft(event.target.value)
            }
          />

          <div className="crow">
            <span className="rx-note">
              {formatCounter(draft)}
            </span>

            <button
              type="button"
              disabled={busy || !draft.trim()}
              onClick={() => postComment(false)}
            >
              {t("comments.post")}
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
                "comments.signIn"
              )
            }
          >
            {t("comments.join")}
          </button>
        </p>
      )}

      {error && (
        <p className="rx-note" role="alert">
          {t(error)}
        </p>
      )}

      {status && (
        <p className="rx-note" role="status">
          {t(status)}
        </p>
      )}

      {loading && (
        <p>{t("comments.loading")}</p>
      )}

      {!loading &&
        !error &&
        comments.length === 0 && (
          <p className="rx-note">
            {t("comments.empty")}
          </p>
        )}

      {topComments.map(comment => {
        const replies =
          getReplies(comment.id);

        return (
          <div key={comment.id}>
            {renderComment(comment)}

            {replies.length > 0 && (
              <div className="replies">
                {replies.map(reply =>
                  renderComment(reply, true)
                )}
              </div>
            )}
          </div>
        );
      })}

      {signInMessage && !user && (
        <SignInModal
          message={t(signInMessage)}
          onClose={() => setSignInMessage("")}
        />
      )}

      {reportTarget && (
        <ReportModal
          busy={busy}
          onClose={() => setReportTarget(null)}
          onSubmit={reason =>
            reportComment(reportTarget, reason)
          }
        />
      )}
    </div>
  );
}
