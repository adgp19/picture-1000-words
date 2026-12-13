#!/usr/bin/env bash
set -euo pipefail
umask 077
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir -m 700 "$tmp/keys" "$tmp/bin" "$tmp/out" "$tmp/fail" "$tmp/decoded"
export GNUPGHOME="$tmp/keys"
gpg --batch --passphrase '' --quick-generate-key 'Synthetic Backup Test' rsa2048 encr 1d
export BACKUP_GPG_FINGERPRINT=$(gpg --batch --with-colons --list-keys | awk -F: '$1=="fpr"{print $10;exit}')
export BACKUP_GPG_PUBLIC_KEY=$(gpg --armor --export "$BACKUP_GPG_FINGERPRINT")
export BACKUP_DB_URL='postgresql://synthetic:synthetic@localhost:1/postgres'
export BACKUP_OUTPUT_DIR="$tmp/out"
cat >"$tmp/bin/supabase" <<'MOCK'
#!/usr/bin/env bash
set -eu
if [[ "$*" == *--help* ]]; then echo '  --remote=<ref|branch|url>'; exit 0; fi
[[ "$3" == "--remote=$BACKUP_DB_URL" ]] || exit 8
[[ "${FAIL_DUMP:-0}" == 0 ]] || exit 9
while (($#)); do
  if [[ "$1" == -f ]]; then printf '%s\n' '-- synthetic SQL' > "$2"; exit 0; fi
  shift
done
exit 1
MOCK
cat >"$tmp/bin/psql" <<'MOCK'
#!/usr/bin/env bash
cat >/dev/null
printf '%s\n' '-- cleanup_deleted_account' '-- on_auth_user_created' '-- cleanup-comment-rate-events'
MOCK
chmod 700 "$tmp/bin/"*
export PATH="$tmp/bin:$PATH"
bash -n "$root/scripts/backup-database.sh"
bash "$root/scripts/backup-database.sh"
(cd "$tmp/out"; sha256sum -c ./*.sha256)
gpg --batch --decrypt "$tmp/out/"*.gpg | tar -xz -C "$tmp/decoded"
(cd "$tmp/decoded"; sha256sum -c SHA256SUMS)
for f in roles schema data history_schema history_data supplemental; do test -s "$tmp/decoded/$f.sql"; done
export BACKUP_OUTPUT_DIR="$tmp/fail"
if FAIL_DUMP=1 bash "$root/scripts/backup-database.sh"; then
  echo 'Expected export failure' >&2; exit 1
fi
test -z "$(ls -A "$tmp/fail")"
echo 'Synthetic backup tests passed'
