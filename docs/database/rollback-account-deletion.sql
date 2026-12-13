-- Disable ACCOUNT_DELETION_ENABLED and redeploy before executing.
-- This removes the cleanup mechanism; it cannot restore deleted accounts.
BEGIN;
SET LOCAL lock_timeout = '5s';
DROP TRIGGER cleanup_deleted_account ON auth.users;
DROP FUNCTION private.cleanup_deleted_account();
COMMIT;
