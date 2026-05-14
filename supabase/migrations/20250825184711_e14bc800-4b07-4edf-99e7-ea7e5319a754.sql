
-- Remove the problematic trigger that creates duplicate auth users
DROP TRIGGER IF EXISTS create_auth_user_trigger ON user_credentials;
DROP FUNCTION IF EXISTS create_auth_user_from_credentials();

-- Add a unique constraint on email to prevent duplicates in user_credentials
ALTER TABLE user_credentials ADD CONSTRAINT user_credentials_email_unique UNIQUE (email);

-- Add a unique constraint on user_id to prevent duplicates
ALTER TABLE user_credentials ADD CONSTRAINT user_credentials_user_id_unique UNIQUE (user_id);

-- Create a function to hash passwords (since we removed the auth user creation)
CREATE OR REPLACE FUNCTION hash_password(password_text TEXT)
RETURNS TEXT AS $$
BEGIN
    RETURN crypt(password_text, gen_salt('bf'));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a trigger to hash passwords when inserting/updating user_credentials
CREATE OR REPLACE FUNCTION hash_user_credential_password()
RETURNS TRIGGER AS $$
BEGIN
    -- Only hash if password_hash is provided and doesn't look like it's already hashed
    IF NEW.password_hash IS NOT NULL AND NEW.password_hash != OLD.password_hash THEN
        -- Check if it's already a bcrypt hash (starts with $2a$, $2b$, or $2y$)
        IF NEW.password_hash !~ '^\$2[aby]\$' THEN
            NEW.password_hash = hash_password(NEW.password_hash);
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger
DROP TRIGGER IF EXISTS hash_password_trigger ON user_credentials;
CREATE TRIGGER hash_password_trigger
    BEFORE INSERT OR UPDATE ON user_credentials
    FOR EACH ROW
    EXECUTE FUNCTION hash_user_credential_password();
