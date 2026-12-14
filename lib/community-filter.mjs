// English selection adapted from LDNOOBW, with local variants and exclusions.
// https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words
// CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
const blocked = new Set((
  "asshole assholes arsehole arseholes bastard bastards bitch bitches bullshit " +
  "cunt cunts dickhead dickheads faggot faggots fuck fucks fucked fucker fuckers " +
  "fuckin fucking fucktard fucktards kike kikes motherfucker motherfuckers motherfucking " +
  "nigga niggas nigger niggers shit shits shitty shitting shithead shitheads " +
  "pussy pussies slut sluts spic spics twat twats whore whores cocksucker cocksuckers"
).split(" "));

function maskToken(token) {
  const key = token.normalize("NFKD").toLowerCase()
    .replace(/[\p{M}\p{Cf}]/gu, "")
    .replace(/[013457@$]/g, c => ({
      "0":"o", "1":"i", "3":"e", "4":"a", "5":"s", "7":"t", "@":"a", "$":"s",
    })[c]);
  if (blocked.has(key)) return "*".repeat(token.length);
  // Usernames often have numeric prefixes or suffixes.
  const core = token.replace(/^\d+|\d+$/g, "");
  return core && core !== token ? token.replace(core, maskToken(core)) : token;
}

export function censor(text) {
  // Preserve punctuation, @mentions and words that merely contain a match.
  return text.replace(/[\p{L}\p{M}\p{Cf}0-9$]+(?:@[\p{L}\p{M}\p{Cf}0-9$]+)*/gu,
    token => {
      const result = maskToken(token);
      return result !== token ? result : token.split("@").map(maskToken).join("@");
    });
}

// Keep in sync with community_private.has_link in docs/database/community-links.sql.
export function hasLink(text) {
  const value = text.normalize("NFKC").toLowerCase()
    .replace(/[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/gu, "")
    .replace(/[。｡]/gu, ".")
    .replace(/\s*(?:\[dot\]|\(dot\)|\[\.\]|\(\.\))\s*|\s+\.\s+/gu, ".");
  return /https?\s*:|hxxps?\s*:|[a-z][a-z0-9+.-]*:\/\/|mailto:|www[0-9]*\.|\/\/[\p{L}\p{N}]/u.test(value)
    || /[\p{L}\p{N}]\.(?:\p{L}{2,63}|xn--[a-z0-9-]+)(?:[^\p{L}\p{N}-]|$)/u.test(value)
    || /(?:[0-9]{1,3}\.){3}[0-9]{1,3}/u.test(value);
}
