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
for cmd in supabase psql gpg sha256sum tar mktemp; do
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
dump --schema supabase_migrations -f "$work/sql/history_schema.sql"
dump --schema supabase_migrations --data-only --use-copy -f "$work/sql/history_data.sql"
# Capture managed-schema custom triggers and cron definitions for reviewed restoration.
if ! PGOPTIONS='-c default_transaction_read_only=on -c search_path=pg_catalog' psql -X -qAt -v ON_ERROR_STOP=1 --dbname "$BACKUP_DB_URL" >"$work/sql/supplemental.sql" 2>"$work/supplemental.log" <<'SQL'
SELECT '-- Review before restoring; do not execute against production.';
SELECT pg_get_triggerdef(oid) || ';'
FROM pg_trigger
WHERE tgrelid = 'auth.users'::regclass AND NOT tgisinternal
ORDER BY tgname;
SELECT format('SELECT cron.schedule(%L, %L, %L);', jobname, schedule, command)
FROM cron.job WHERE jobname = 'cleanup-comment-rate-events' AND active;
SQL
then
  echo 'Supplemental export failed.' >&2
  exit 1
fi
for expected in cleanup_deleted_account on_auth_user_created cleanup-comment-rate-events; do
  grep -Fq "$expected" "$work/sql/supplemental.sql" || exit 1
done
for f in roles schema data history_schema history_data supplemental; do
  test -s "$work/sql/$f.sql"
done
(
  cd "$work/sql"
  sha256sum roles.sql schema.sql data.sql history_schema.sql history_data.sql supplemental.sql > SHA256SUMS
  sha256sum -c SHA256SUMS >/dev/null
)
name="database-candidate-$(date -u +%Y%m%dT%H%M%SZ)-${work##*.}.tar.gz.gpg"
tar -C "$work/sql" -czf - roles.sql schema.sql data.sql history_schema.sql history_data.sql supplemental.sql SHA256SUMS |
  gpg --batch --yes --trust-model always --recipient "$BACKUP_GPG_FINGERPRINT" --encrypt --output "$work/$name"
test -s "$work/$name"
(
  cd "$work"
  sha256sum "$name" > "$name.sha256"
  sha256sum -c "$name.sha256" >/dev/null
)
cp -- "$work/$name" "$work/$name.sha256" "$BACKUP_OUTPUT_DIR/"
echo 'Encrypted candidate created. Review supplemental SQL and verify isolated restoration before relying on this archive.'
