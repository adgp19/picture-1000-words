"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getStory } from "@/lib/stories";
import SiteLink from "@/components/SiteLink";
import SignInModal from "./SignInModal";

export default function Profile() {
  const { user, authReady, supabase } = useAuth();
  const [showModal, setShowModal] = useState(false);

  if (!authReady) {
    return <p>Loading account...</p>;
  }

  if (!user) {
    return (
      <section id="profile">
        <h2>Your profile</h2>

        <p>
          Sign in to see your liked stories and manage
          your profile.
        </p>

        <button onClick={() => setShowModal(true)}>
          Sign in
        </button>

        {showModal && (
          <SignInModal
            onClose={() => setShowModal(false)}
          />
        )}
      </section>
    );
  }

  return (
    <ProfileContent
      key={user.id}
      user={user}
      supabase={supabase}
    />
  );
}

function ProfileContent({ user, supabase }) {
  const [name, setName] = useState("");
  const [likes, setLikes] = useState([]);
  const [ratings, setRatings] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const [profile, liked, rated] =
          await Promise.all([
            supabase
              .from("profiles")
              .select("display_name")
              .eq("id", user.id)
              .maybeSingle(),

            supabase
              .from("likes")
              .select("story,created_at")
              .eq("user_id", user.id)
              .order("created_at", {
                ascending: false,
              }),

            supabase
              .from("ratings")
              .select("story,stars")
              .eq("user_id", user.id),
          ]);

        if (!active) return;

        const error =
          profile.error || liked.error || rated.error;

        if (error) throw error;

        setName(profile.data?.display_name ?? "");
        setLikes(liked.data ?? []);
        setRatings(rated.data ?? []);
      } catch (error) {
        if (active) {
          setLoadError(error.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [supabase, user.id]);

  async function saveName(event) {
    event.preventDefault();

    const value = name.trim();

    if (value.length < 2 || value.length > 30) {
      setStatus(
        "Your name should be 2 to 30 characters."
      );
      return;
    }

    setSaving(true);
    setStatus("");

    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({ display_name: value })
        .eq("id", user.id)
        .select("display_name")
        .single();

      if (error) throw error;

      setName(data.display_name);
      setStatus("Name updated.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p>Loading profile...</p>;
  }

  if (loadError) {
    return (
      <section id="profile">
        <h2>Your profile</h2>
        <p role="alert">
          Unable to load profile: {loadError}
        </p>
      </section>
    );
  }

  const likedStories = likes
    .map((item) => getStory(item.story))
    .filter(Boolean);

  const ratedStories = ratings
    .map((item) => ({
      entry: getStory(item.story),
      stars: item.stars,
    }))
    .filter((item) => item.entry);

  return (
    <section
      id="profile"
      className="notranslate"
      translate="no"
    >
      <h2>Your profile</h2>

      <p className="rx-note">
        Your display name identifies you to other readers.
        Manage your personal story activity here.
      </p>

      <form className="pf-name" onSubmit={saveName}>
        <input
          type="text"
          value={name}
          maxLength={30}
          aria-label="Display name"
          onChange={(event) =>
            setName(event.target.value)
          }
        />

        <button disabled={saving} type="submit">
          {saving ? "Saving..." : "Save name"}
        </button>
      </form>

      {status && (
        <p className="rx-note" role="status">
          {status}
        </p>
      )}

      <p className="rx-note">
        Signed in as {user.email || "your account"}.
      </p>

      <h3>Stories you liked</h3>

      {likedStories.length === 0 ? (
        <p>
          You haven't liked any stories yet.
          Open a story and tap the heart.
        </p>
      ) : (
        <ul className="pf-list">
          {likedStories.map((entry) => (
            <li key={entry.file}>
              <SiteLink href={`/stories/${entry.file}`}>
                {entry.title}
              </SiteLink>
              {" "}
              <small>by {entry.author}</small>
            </li>
          ))}
        </ul>
      )}

      <h3>Your ratings</h3>

      {ratedStories.length === 0 ? (
        <p>You haven't rated any stories yet.</p>
      ) : (
        <ul className="pf-list">
          {ratedStories.map(({ entry, stars }) => (
            <li key={entry.file}>
              <SiteLink href={`/stories/${entry.file}`}>
                {entry.title}
              </SiteLink>
              {" "}
              <small aria-label={`${stars} out of 5 stars`}>
                {"★".repeat(stars)}
                {"☆".repeat(5 - stars)}
              </small>
            </li>
          ))}
        </ul>
      )}

      <h3>Your account</h3>

      <p>
        To request deletion of your account and its
        associated data, email{" "}
        <a href="mailto:support@pictureonethousandwords.com?subject=Delete%20my%20account">
          support@pictureonethousandwords.com
        </a>
        {" "}from the address on your account.
      </p>
    </section>
  );
}