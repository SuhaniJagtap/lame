
-- Create a sessions table to manage custom authentication sessions
CREATE TABLE public.user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES user_credentials(user_id) ON DELETE CASCADE,
  session_token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_accessed TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on sessions table
ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for sessions
CREATE POLICY "Users can access their own sessions"
  ON public.user_sessions
  FOR ALL
  USING (user_id = current_setting('app.current_user_id', true));

-- Create function to generate session tokens
CREATE OR REPLACE FUNCTION public.create_user_session(input_user_id TEXT)
RETURNS TABLE(session_token TEXT, expires_at TIMESTAMP WITH TIME ZONE)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_token TEXT;
  expiry_time TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Generate a random session token
  new_token := encode(gen_random_bytes(32), 'base64');
  
  -- Set expiry to 7 days from now
  expiry_time := NOW() + INTERVAL '7 days';
  
  -- Insert the session
  INSERT INTO public.user_sessions (user_id, session_token, expires_at)
  VALUES (input_user_id, new_token, expiry_time);
  
  -- Return the token and expiry
  RETURN QUERY SELECT new_token, expiry_time;
END;
$$;

-- Create function to validate session tokens
CREATE OR REPLACE FUNCTION public.validate_session_token(token TEXT)
RETURNS TABLE(user_id TEXT, is_valid BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  session_user_id TEXT;
  session_expires TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Get session details
  SELECT us.user_id, us.expires_at
  INTO session_user_id, session_expires
  FROM public.user_sessions us
  WHERE us.session_token = token;
  
  -- Check if session exists and is not expired
  IF session_user_id IS NOT NULL AND session_expires > NOW() THEN
    -- Update last accessed time
    UPDATE public.user_sessions 
    SET last_accessed = NOW() 
    WHERE session_token = token;
    
    RETURN QUERY SELECT session_user_id, TRUE;
  ELSE
    RETURN QUERY SELECT NULL::TEXT, FALSE;
  END IF;
END;
$$;

-- Create function to cleanup expired sessions
CREATE OR REPLACE FUNCTION public.cleanup_expired_sessions()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM public.user_sessions 
  WHERE expires_at < NOW();
END;
$$;

-- Update user_profiles table to use user_id from user_credentials instead of auth.users
-- First, add the new column
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS credential_user_id TEXT;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_user_profiles_credential_user_id ON public.user_profiles(credential_user_id);

-- Update existing profiles to link to credentials (if any exist)
UPDATE public.user_profiles 
SET credential_user_id = uc.user_id
FROM public.user_credentials uc
WHERE public.user_profiles.email = uc.email;
