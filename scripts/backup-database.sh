#!/usr/bin/env bash
# Creates an encrypted logical backup candidate; not a complete recovery archive.
set +x
set -euo pipefail
umask 077
: "${BACKUP_DB_URL:?Missing database connection secret}"
: "${BACKUP_GPG_PUBLIC_KEY:?Missing encryption public key}"
: "${BACKUP_GPG_FINGERPRINT:?Missing trusted key fingerprint}"
: "${BACKUP_OUTPUT_DIR:?Missing private output directory}"
[[ "$BACKUP_GPG_FINGERPRINT" =~ ^[A-Fa-f0-9]{40}$ ]] || exit 1
for cmd in supabase gpg sha256sum tar mktemp; do
  command -v "$cmd" >/dev/null || exit 1
done
[[ -d "$BACKUP_OUTPUT_DIR" && ! -L "$BACKUP_OUTPUT_DIR" ]] || exit 1
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
mkdir -m 700 "$work/sql" "$work/gnupg"
export GNUPGHOME="$work/gnupg"
printf '%s\n' "$BACKUP_GPG_PUBLIC_KEY" | gpg --batch --import >/dev/null 2>&1
gpg --batch --list-keys "$BACKUP_GPG_FINGERPRINT" >/dev/null 2>&1
help=$(supabase db dump --help)
if grep -q -- '--db-url' <<< "$help"; then
  target=(--db-url "$BACKUP_DB_URL")
elif grep -q -- '--remote' <<< "$help"; then
  # Do not guess whether --remote accepts a URI.
  echo 'Unsupported CLI connection syntax; review installed version.' >&2
  exit 1
else
  exit 1
fi
dump() {
  if ! supabase db dump "${target[@]}" "$@" >"$work/dump.log" 2>&1; then
    echo 'Database export failed; inspect securely outside CI.' >&2
    exit 1
  fi
}
dump --role-only -f "$work/sql/roles.sql"
dump -f "$work/sql/schema.sql"
dump --data-only --use-copy -f "$work/sql/data.sql"
for f in roles schema data; do
  test -s "$work/sql/$f.sql"
done
(
  cd "$work/sql"
  sha256sum roles.sql schema.sql data.sql > SHA256SUMS
  sha256sum -c SHA256SUMS >/dev/null
)
name="database-candidate-$(date -u +%Y%m%dT%H%M%SZ)-${work##*.}.tar.gz.gpg"
tar -C "$work/sql" -czf - roles.sql schema.sql data.sql SHA256SUMS |
  gpg --batch --yes --trust-model always --recipient "$BACKUP_GPG_FINGERPRINT" --encrypt --output "$work/$name"
test -s "$work/$name"
(
  cd "$work"
  sha256sum "$name" > "$name.sha256"
  sha256sum -c "$name.sha256" >/dev/null
)
cp -- "$work/$name" "$work/$name.sha256" "$BACKUP_OUTPUT_DIR/"
echo 'Encrypted candidate created. Supplemental SQL and isolated restore verification remain required.'
