"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import SignInModal from "./SignInModal";
import StoryComments from "./StoryComments";

export default function StoryReactions({ slug }) {
  const { supabase, user, authReady } = useAuth();

  if (!authReady) {
    return <p>Loading reactions...</p>;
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
  const [signInMessage, setSignInMessage] = useState("");

  async function loadReactions() {
    const statsResult = await supabase.rpc("story_stats");

    if (statsResult.error) {
      throw statsResult.error;
    }

    const row = statsResult.data?.find(
      (item) => item.story === slug
    );

    let personalLike = false;
    let personalRating = 0;

    if (user) {
      const [likeResult, ratingResult] =
        await Promise.all([
          supabase
            .from("likes")
            .select("story")
            .eq("story", slug)
            .eq("user_id", user.id)
            .maybeSingle(),

          supabase
            .from("ratings")
            .select("stars")
            .eq("story", slug)
            .eq("user_id", user.id)
            .maybeSingle(),
        ]);

      if (likeResult.error) throw likeResult.error;
      if (ratingResult.error) throw ratingResult.error;

      personalLike = Boolean(likeResult.data);
      personalRating = ratingResult.data?.stars ?? 0;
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
  }

  function applyReactions(result) {
    setStats(result.stats);
    setLiked(result.liked);
    setRating(result.rating);
  }

  useEffect(() => {
    let active = true;

    loadReactions()
      .then((result) => {
        if (active) applyReactions(result);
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
  }, [supabase, slug, user?.id]);

  async function toggleLike() {
    if (!user) {
      setSignInMessage("Sign in to like stories.");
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
          .eq("user_id", user.id);
      } else {
        result = await supabase
          .from("likes")
          .insert({
            story: slug,
            user_id: user.id,
          });
      }

      if (
        result.error &&
        !(result.error.code === "23505" && !liked)
      ) {
        throw result.error;
      }

      applyReactions(await loadReactions());
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function updateRating(stars) {
    if (!user) {
      setSignInMessage("Sign in to rate stories.");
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
          .eq("user_id", user.id);
      } else {
        result = await supabase
          .from("ratings")
          .upsert(
            {
              user_id: user.id,
              story: slug,
              stars,
            },
            {
              onConflict: "user_id,story",
            }
          );
      }

      if (result.error) throw result.error;

      applyReactions(await loadReactions());
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="reactions"
      className="notranslate"
      translate="no"
    >
      {loading ? (
        <p>Loading reactions...</p>
      ) : (
        <div id="rx-actions" className="rx-actions">
          <button
            type="button"
            className={`react${liked ? " on" : ""}`}
            aria-pressed={liked}
            disabled={busy}
            onClick={toggleLike}
          >
            {liked ? "♥ Liked" : "♡ Like"}
            {" · "}
            {stats.likes}
          </button>

          <span>
            <span
              className="stars"
              role="group"
              aria-label="Your rating"
            >
              {[1, 2, 3, 4, 5].map((stars) => (
                <button
                  key={stars}
                  type="button"
                  className={`starbtn${
                    stars <= rating ? " on" : ""
                  }`}
                  aria-label={`Rate ${stars} ${
                    stars === 1 ? "star" : "stars"
                  }`}
                  aria-pressed={rating === stars}
                  disabled={busy}
                  onClick={() => updateRating(stars)}
                >
                  ★
                </button>
              ))}
            </span>

            <div className="rx-note">
              {rating > 0 &&
                `You rated this ${rating}. `}

              {stats.count > 0 && stats.avg !== null
                ? `${stats.avg.toFixed(1)} average · ${
                    stats.count
                  } ${
                    stats.count === 1
                      ? "rating"
                      : "ratings"
                  }`
                : "No ratings yet"}
            </div>
          </span>
        </div>
      )}

      {error && (
        <p className="rx-note" role="alert">
          {error}
        </p>
      )}

      {signInMessage && !user && (
        <SignInModal
          message={signInMessage}
          onClose={() => setSignInMessage("")}
        />
      )}
      <StoryComments slug={slug} />
    </section>
  );
}