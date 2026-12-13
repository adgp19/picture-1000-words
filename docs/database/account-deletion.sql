-- Draft: review and test before enabling ACCOUNT_DELETION_ENABLED.
-- Existing moderation records may refer to previously deleted accounts.
-- Remove records authored by the account being deleted.
BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE FUNCTION private.cleanup_deleted_account()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.moderation_log WHERE admin_id = OLD.id;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION private.cleanup_deleted_account() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER cleanup_deleted_account BEFORE DELETE ON auth.users
FOR EACH ROW EXECUTE FUNCTION private.cleanup_deleted_account();
COMMIT;
