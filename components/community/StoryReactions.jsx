"use client";

import {
  useState,
  useEffect,
  useCallback,
} from "react";

import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/useTranslation";

import SignInModal from "./SignInModal";
import StoryComments from "./StoryComments";

export default function StoryReactions({ slug }) {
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
        {t("reactions.loading")}
      </p>
    );
  }

  return (
    <ReactionContent
      key={`${slug}:${user?.id ?? "guest"}`}
      slug={slug}
      user={user}
      supabase={supabase}
    />
  );
}

function ReactionContent({ slug, user, supabase }) {
  const {
    t,
    language,
    direction,
  } = useTranslation();

  const [stats, setStats] = useState({
    likes: 0,
    avg: null,
    count: 0,
  });

  const [liked, setLiked] = useState(false);
  const [rating, setRating] = useState(0);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [signInMessage, setSignInMessage] =
    useState("");

  const userId = user?.id;

  const numberFormat =
    new Intl.NumberFormat(language);

  const ratingFormat =
    new Intl.NumberFormat(language, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });

  const loadReactions = useCallback(async () => {
    const statsResult =
      await supabase.rpc("story_stats");

    if (statsResult.error) {
      throw statsResult.error;
    }

    const row = statsResult.data?.find(
      item => item.story === slug
    );

    let personalLike = false;
    let personalRating = 0;

    if (userId) {
      const [likeResult, ratingResult] =
        await Promise.all([
          supabase
            .from("likes")
            .select("story")
            .eq("story", slug)
            .eq("user_id", userId)
            .maybeSingle(),

          supabase
            .from("ratings")
            .select("stars")
            .eq("story", slug)
            .eq("user_id", userId)
            .maybeSingle(),
        ]);

      if (likeResult.error) {
        throw likeResult.error;
      }

      if (ratingResult.error) {
        throw ratingResult.error;
      }

      personalLike = Boolean(likeResult.data);

      personalRating =
        ratingResult.data?.stars ?? 0;
    }

    return {
      stats: {
        likes: Number(row?.likes ?? 0),
        avg:
          row?.rating_avg == null
            ? null
            : Number(row.rating_avg),
        count: Number(row?.rating_count ?? 0),
      },
      liked: personalLike,
      rating: personalRating,
    };
  }, [supabase, slug, userId]);

  function applyReactions(result) {
    setStats(result.stats);
    setLiked(result.liked);
    setRating(result.rating);
  }

  useEffect(() => {
    let active = true;

    loadReactions()
      .then(result => {
        if (active) {
          applyReactions(result);
        }
      })
      .catch(error => {
        if (active) {
          console.error(
            "Loading reactions failed:",
            error.message
          );

          setError("reactions.loadError");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [loadReactions]);

  async function toggleLike() {
    if (!userId) {
      setSignInMessage(
        "reactions.signInLike"
      );
      return;
    }

    if (busy || loading) return;

    setBusy(true);
    setError("");

    try {
      let result;

      if (liked) {
        result = await supabase
          .from("likes")
          .delete()
          .eq("story", slug)
          .eq("user_id", userId);
      } else {
        result = await supabase
          .from("likes")
          .insert({
            story: slug,
            user_id: userId,
          });
      }

      if (
        result.error &&
        !(
          result.error.code === "23505" &&
          !liked
        )
      ) {
        throw result.error;
      }

      applyReactions(await loadReactions());
    } catch (error) {
      console.error(
        "Like update failed:",
        error.message
      );

      setError("reactions.likeError");
    } finally {
      setBusy(false);
    }
  }

  async function updateRating(stars) {
    if (!userId) {
      setSignInMessage(
        "reactions.signInRate"
      );
      return;
    }

    if (busy || loading) return;

    setBusy(true);
    setError("");

    try {
      let result;

      if (rating === stars) {
        result = await supabase
          .from("ratings")
          .delete()
          .eq("story", slug)
          .eq("user_id", userId);
      } else {
        result = await supabase
          .from("ratings")
          .upsert(
            {
              user_id: userId,
              story: slug,
              stars,
            },
            {
              onConflict: "user_id,story",
            }
          );
      }

      if (result.error) {
        throw result.error;
      }

      applyReactions(await loadReactions());
    } catch (error) {
      console.error(
        "Rating update failed:",
        error.message
      );

      setError("reactions.ratingError");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="reactions"
      className="notranslate"
      translate="no"
      lang={language}
      dir={direction}
    >
      {loading ? (
        <p>{t("reactions.loading")}</p>
      ) : (
        <div
          id="rx-actions"
          className="rx-actions"
        >
          <button
            type="button"
            className={`react${liked ? " on" : ""}`}
            aria-pressed={liked}
            disabled={busy}
            onClick={toggleLike}
          >
            <span className="like-label">
              {`${liked ? "♥" : "♡"} ${t(
                liked
                  ? "reactions.liked"
                  : "reactions.like"
              )} · ${numberFormat.format(stats.likes)}`}
            </span>
          </button>

          <div className="rating-controls">
            <span
              className="stars"
              role="group"
              aria-label={t("reactions.yourRating")}
              dir="ltr"
            >
              {[1, 2, 3, 4, 5].map(stars => (
                <button
                  key={stars}
                  type="button"
                  className={`starbtn${
                    stars <= rating ? " on" : ""
                  }`}
                  aria-label={t("profile.stars", {
                    count: numberFormat.format(stars),
                  })}
                  aria-pressed={rating === stars}
                  disabled={busy}
                  onClick={() => updateRating(stars)}
                >
                  ★
                </button>
              ))}
            </span>

            <div className="rx-note">
              {rating > 0 && (
                <>
                  {t("reactions.rated", {
                    count: numberFormat.format(rating),
                  })}

                  {" "}
                </>
              )}

              {stats.count > 0 &&
              stats.avg !== null
                ? t("reactions.average", {
                    average: ratingFormat.format(
                      stats.avg
                    ),
                    count: numberFormat.format(
                      stats.count
                    ),
                  })
                : t("card.noRatings")}
            </div>
          </div>
        </div>
      )}

      {error && (
        <p
          className="rx-note"
          role="alert"
        >
          {t(error)}
        </p>
      )}

      {signInMessage && !user && (
        <SignInModal
          message={t(signInMessage)}
          onClose={() => setSignInMessage("")}
        />
      )}

      <StoryComments slug={slug} />
    </section>
  );
}