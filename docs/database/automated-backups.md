# Automated database backups

Status: development only. Do not enable production exports until a disposable database export and restore succeeds.

## Activation gates

- Verify the pinned Supabase CLI 3.6.0 against a disposable PostgreSQL 17 Supabase instance.
- Confirm auth records, migration history, custom triggers, grants, RLS and cron recovery.
- Select private independent storage and confirm its access policy and costs.
- Generate an encryption key offline and retain a tested private-key recovery copy separately.
- Configure a protected GitHub environment for production backup credentials; never commit connection strings or private keys.
- Review repository visibility and workflow access. Do not upload production archives to public workflow artifacts.
- Review and merge the workflow into the default branch before enabling a weekly schedule (GitHub schedules run from the default branch).

## Execution contract

Run scripts/backup-database.sh with Bash, Supabase CLI 3.6.0, Docker, psql, GPG and GNU coreutils. Provide BACKUP_DB_URL, BACKUP_GPG_PUBLIC_KEY, BACKUP_GPG_FINGERPRINT and BACKUP_OUTPUT_DIR through protected configuration. The output directory must be private and outside the checkout. Use a TLS-protected database connection. Never enable shell tracing.

Use a single concurrency group, no cancellation of active backups, a bounded job timeout, and failure notifications. Upload only encrypted archives and their checksum files to the approved destination. Verify the downloaded archive checksum and periodically decrypt and validate all six SQL checksums offline. Keep four weekly and three monthly copies plus the pre-cutover archive as needed; never prune the last known recoverable copy.

Separate logical exports are not a single consistent snapshot. Storage objects, hosted configuration and OAuth settings require separate recovery planning. The supplemental SQL is for reviewed isolated restoration only. Never restore into production as part of CI.
