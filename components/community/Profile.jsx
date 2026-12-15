"use client";

import { censor, hasLink } from "@/lib/community-filter.mjs";

import { useEffect, useState } from "react";

import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/useTranslation";
import { useStoryTranslation } from "@/contexts/useStoryTranslation";

import { useCatalog } from "@/contexts/useCatalog";

import SiteLink from "@/components/SiteLink";
import SignInModal from "./SignInModal";
import DeleteAccount from "./DeleteAccount";

const SUPPORT_EMAIL =
  "support@pictureonethousandwords.com";

export default function Profile() {
  const {
    user,
    authReady,
    supabase,
  } = useAuth();

  const {
    t,
    language,
    languageReady,
    direction,
  } = useTranslation();

  const [showModal, setShowModal] =
    useState(false);

  if (!languageReady) {
    return null;
  }

  if (!authReady) {
    return (
      <p
        className="notranslate"
        translate="no"
        lang={language}
        dir={direction}
      >
        {t("auth.loading")}
      </p>
    );
  }

  if (!user) {
    return (
      <section
        id="profile"
        className="notranslate"
        translate="no"
        lang={language}
        dir={direction}
      >
        <h2>{t("profile.title")}</h2>

        <p>{t("profile.guest")}</p>

        <button
          onClick={() => setShowModal(true)}
        >
          {t("auth.signIn")}
        </button>

        {showModal && (
          <SignInModal
            message={t("profile.guest")}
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

// Display the human-translated story title
// whenever one is available.

function ProfileStoryLink({ entry }) {
  const translation =
    useStoryTranslation(entry);

  return (
    <SiteLink href={`/stories/${entry.slug ?? entry.file}`}>
      <bdi>
        {translation?.title ?? entry.title}
      </bdi>
    </SiteLink>
  );
}

function ProfileContent({ user, supabase }) {
  const catalog = useCatalog();
  const getStory = slug => catalog.find(entry => entry.file === slug);
  const {
    t,
    language,
    direction,
  } = useTranslation();

  const [name, setName] = useState("");
  const [likes, setLikes] = useState([]);
  const [ratings, setRatings] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  const numberFormat =
    new Intl.NumberFormat(language);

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
          profile.error ||
          liked.error ||
          rated.error;

        if (error) throw error;

        setName(
          censor(profile.data?.display_name ?? "")
        );

        setLikes(liked.data ?? []);
        setRatings(rated.data ?? []);
      } catch (error) {
        if (active) {
          console.error(
            "Profile loading failed:",
            error.message
          );

          setLoadError("profile.loadError");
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

    if (hasLink(name)) {
      setStatus("common.noLinks");
      return;
    }
    const value = censor(name.trim());

    if (
      value.length < 2 ||
      value.length > 30
    ) {
      setStatus("profile.nameInvalid");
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

      setName(censor(data.display_name));
      setStatus("profile.nameUpdated");
    } catch (error) {
      console.error(
        "Profile update failed:",
        error.message
      );

      if (error.message === "community_links_not_allowed") {
        setStatus("common.noLinks");
        return;
      }
      setStatus(error.code === "23505" ? "profile.nameTaken" : "profile.saveError");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <p
        className="notranslate"
        translate="no"
        lang={language}
        dir={direction}
      >
        {t("profile.loading")}
      </p>
    );
  }

  if (loadError) {
    return (
      <section
        id="profile"
        className="notranslate"
        translate="no"
        lang={language}
        dir={direction}
      >
        <h2>{t("profile.title")}</h2>

        <p role="alert">
          {t(loadError)}
        </p>
      </section>
    );
  }

  const likedStories = likes
    .map(item => getStory(item.story))
    .filter(Boolean);

  const ratedStories = ratings
    .map(item => ({
      entry: getStory(item.story),
      stars: item.stars,
    }))
    .filter(item => item.entry);

  function renderSignedInMessage() {
    return t("profile.signedIn")
      .split(/(\{email\})/g)
      .map((part, index) => {
        if (part === "{email}") {
          return (
            <bdi key={index}>
              {user.email ||
                t("profile.accountFallback")}
            </bdi>
          );
        }

        return part;
      });
  }

  function renderDeletionMessage() {
    return t("profile.deletion")
      .split(/(\{email\})/g)
      .map((part, index) => {
        if (part === "{email}") {
          return (
            <a
              key={index}
              dir="ltr"
              href={`mailto:${SUPPORT_EMAIL}?subject=Delete%20my%20account`}
            >
              {SUPPORT_EMAIL}
            </a>
          );
        }

        return part;
      });
  }

  return (
    <section
      id="profile"
      className="notranslate"
      translate="no"
      lang={language}
      dir={direction}
    >
      <h2>{t("profile.title")}</h2>

      <p className="rx-note">
        {t("profile.description")}
      </p>

      <form
        className="pf-name"
        onSubmit={saveName}
      >
        <input
          type="text"
          dir="auto"
          value={name}
          maxLength={30}
          aria-label={t("profile.displayName")}
          placeholder={t("profile.displayName")}
          onChange={event =>
            setName(event.target.value)
          }
        />

        <button
          disabled={saving}
          type="submit"
        >
          {saving
            ? t("profile.saving")
            : t("profile.saveName")}
        </button>
      </form>

      {status && (
        <p
          className="rx-note"
          role="status"
        >
          {t(status)}
        </p>
      )}

      <p className="rx-note">
        {renderSignedInMessage()}
      </p>

      <h3>{t("profile.liked")}</h3>

      {likedStories.length === 0 ? (
        <p>{t("profile.noLikes")}</p>
      ) : (
        <ul className="pf-list">
          {likedStories.map(entry => (
            <li key={entry.file}>
              <ProfileStoryLink entry={entry} />

              {" "}

              <small>
                {t("card.author", {
                  author: entry.author,
                })}
              </small>
            </li>
          ))}
        </ul>
      )}

      <h3>{t("profile.ratings")}</h3>

      {ratedStories.length === 0 ? (
        <p>{t("profile.noRatings")}</p>
      ) : (
        <ul className="pf-list">
          {ratedStories.map(({ entry, stars }) => (
            <li key={entry.file}>
              <ProfileStoryLink entry={entry} />

              {" "}

              <small
                role="img"
                aria-label={t("profile.stars", {
                  count: numberFormat.format(stars),
                })}
              >
                {"★".repeat(stars)}
                {"☆".repeat(5 - stars)}
              </small>
            </li>
          ))}
        </ul>
      )}

      <h3>{t("profile.account")}</h3>

      <DeleteAccount supabase={supabase} userId={user.id} />

      <p>
        {renderDeletionMessage()}
      </p>
    </section>
  );
}
