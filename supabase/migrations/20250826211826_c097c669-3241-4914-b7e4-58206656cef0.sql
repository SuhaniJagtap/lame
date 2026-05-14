
-- 1) Ensure pgcrypto is enabled in the extensions schema
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 2) Recreate password hashing trigger function to use extensions.crypt/gen_salt
CREATE OR REPLACE FUNCTION public.hash_user_credential_password()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Hash only when provided and changed
    IF NEW.password_hash IS NOT NULL 
       AND (TG_OP = 'INSERT' OR NEW.password_hash IS DISTINCT FROM OLD.password_hash) THEN
        -- If not already a bcrypt hash
        IF NEW.password_hash !~ '^\$2[aby]\$' THEN
            NEW.password_hash = extensions.crypt(NEW.password_hash, extensions.gen_salt('bf'));
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

-- 3) Ensure trigger exists on user_credentials
DROP TRIGGER IF EXISTS hash_password_trigger ON public.user_credentials;
CREATE TRIGGER hash_password_trigger
    BEFORE INSERT OR UPDATE ON public.user_credentials
    FOR EACH ROW
    EXECUTE FUNCTION public.hash_user_credential_password();

-- 4) Re-hash any existing plaintext passwords safely
UPDATE public.user_credentials 
SET password_hash = extensions.crypt(password_hash, extensions.gen_salt('bf'))
WHERE password_hash IS NOT NULL 
  AND password_hash !~ '^\$2[aby]\$'
  AND is_active = true;

-- 5) Recreate verify_user_password to use extensions.crypt explicitly
CREATE OR REPLACE FUNCTION public.verify_user_password(input_user_id text, input_password text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  stored_hash TEXT;
BEGIN
  SELECT password_hash INTO stored_hash
  FROM public.user_credentials
  WHERE user_id = input_user_id AND is_active = true;

  IF stored_hash IS NULL THEN
    RETURN FALSE;
  END IF;

  RETURN (extensions.crypt(input_password, stored_hash) = stored_hash);
END;
$$;

-- 6) Recreate create_user_session to use extensions.gen_random_bytes explicitly
CREATE OR REPLACE FUNCTION public.create_user_session(input_user_id text)
RETURNS TABLE(session_token text, expires_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_token TEXT;
  expiry_time timestamptz;
BEGIN
  new_token := encode(extensions.gen_random_bytes(32), 'base64');
  expiry_time := now() + interval '7 days';

  INSERT INTO public.user_sessions (user_id, session_token, expires_at)
  VALUES (input_user_id, new_token, expiry_time);

  RETURN QUERY SELECT new_token, expiry_time;
END;
$$;
