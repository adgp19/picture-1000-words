-- Review and apply only after backup and isolated testing.
BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE UNIQUE INDEX profiles_display_name_unique_ci ON public.profiles (lower(btrim(display_name)));
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  candidate text;
BEGIN
  LOOP
    candidate := 'Reader ' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 20);
    INSERT INTO public.profiles (id, display_name) VALUES (NEW.id, candidate)
    ON CONFLICT (lower(btrim(display_name))) DO NOTHING;
    IF FOUND THEN RETURN NEW; END IF;
  END LOOP;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
COMMIT;
