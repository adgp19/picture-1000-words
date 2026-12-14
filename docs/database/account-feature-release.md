# Account feature release checklist

Development and production currently share a database. Do not enable account deletion on either deployment until an isolated end-to-end test succeeds.

## Before applying
- Verify exact release commit CI, including browser checks.
- Obtain a fresh encrypted backup and verify its checksums. Existing backups have not been restored in isolation.
- Confirm zero duplicate groups using lower(btrim(display_name)).
- Obtain explicit approval for live database changes.
- Keep ACCOUNT_DELETION_ENABLED unset or false.
- Apply unique-display-names.sql and account-deletion.sql as tracked migrations.
- Verify index, registration function, cleanup trigger and revoked function permissions.
- Update backup supplemental trigger definitions.

## Preview and release
- Use a separate test database with synthetic accounts and no production credentials for destructive API tests.
- Store service role credentials only in server-side environment variables; never use NEXT_PUBLIC_ for secrets.
- Verify same-origin requests, stale account rejection, cancellation, duplicate-name feedback, actual deletion, session cleanup and preservation of unrelated accounts.
- Confirm provider log and backup retention limitations.
- Obtain explicit production release approval.

## Rollback
Disable deletion and redeploy first. Roll back the website to its prior known-good release if needed. Database rollback scripts are separate; removing the unique index permits duplicate names again. Prefer retaining the index if compatible. Removing the cleanup trigger stops moderation-record cleanup on subsequent account deletion. Neither script restores deleted data. Do not restore an entire production backup merely to undo a deletion: this could overwrite unrelated changes and resurrect deleted personal data.

Rollback-only SQL checks passed for forward migrations, synthetic registration, uniqueness and cascades. The rollback scripts and isolated API workflow still need verification.
