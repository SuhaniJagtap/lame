
-- Create or replace the trigger function to hash passwords
CREATE OR REPLACE FUNCTION public.hash_user_credential_password()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Only hash if password_hash is provided and doesn't look like it's already hashed
    IF NEW.password_hash IS NOT NULL AND (OLD.password_hash IS NULL OR NEW.password_hash != OLD.password_hash) THEN
        -- Check if it's already a bcrypt hash (starts with $2a$, $2b$, or $2y$)
        IF NEW.password_hash !~ '^\$2[aby]\$' THEN
            NEW.password_hash = crypt(NEW.password_hash, gen_salt('bf'));
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$;

-- Create the trigger on user_credentials table
DROP TRIGGER IF EXISTS hash_password_trigger ON public.user_credentials;
CREATE TRIGGER hash_password_trigger
    BEFORE INSERT OR UPDATE ON public.user_credentials
    FOR EACH ROW
    EXECUTE FUNCTION public.hash_user_credential_password();

-- Re-hash existing plain text passwords in user_credentials
UPDATE public.user_credentials 
SET password_hash = crypt(password_hash, gen_salt('bf'))
WHERE password_hash IS NOT NULL 
AND password_hash !~ '^\$2[aby]\$'
AND is_active = true;
