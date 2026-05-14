
-- Create function to verify user password against stored hash
CREATE OR REPLACE FUNCTION public.verify_user_password(
  input_user_id TEXT,
  input_password TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  stored_hash TEXT;
BEGIN
  -- Get the stored password hash for the user
  SELECT password_hash INTO stored_hash
  FROM user_credentials
  WHERE user_id = input_user_id AND is_active = true;
  
  -- If no hash found, return false
  IF stored_hash IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Verify the password against the stored hash using crypt
  RETURN (crypt(input_password, stored_hash) = stored_hash);
END;
$$;
