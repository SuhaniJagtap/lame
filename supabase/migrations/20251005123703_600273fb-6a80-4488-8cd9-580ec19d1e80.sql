-- Fix ambiguous column reference in validate_session_server_side function
-- Drop and recreate with proper parameter naming
-- ============================================================================

DROP FUNCTION IF EXISTS public.validate_session_server_side(TEXT);

CREATE FUNCTION public.validate_session_server_side(p_session_token TEXT)
RETURNS TABLE(
  is_valid BOOLEAN,
  user_id UUID,
  user_name TEXT,
  user_email TEXT,
  user_role user_role,
  expires_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user TEXT;
  v_valid BOOLEAN;
  v_user_id UUID;
  v_name TEXT;
  v_email TEXT;
  v_role user_role;
  v_expires TIMESTAMPTZ;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(p_session_token) AS t;
  
  IF NOT v_valid OR v_user IS NULL THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::user_role, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  -- Get user details - using p_session_token to avoid ambiguity
  SELECT 
    up.user_id,
    up.name,
    up.email,
    COALESCE(ur.role, up.role) as role,
    us.expires_at
  INTO v_user_id, v_name, v_email, v_role, v_expires
  FROM public.user_profiles up
  LEFT JOIN public.user_roles ur ON ur.user_id = up.user_id
  LEFT JOIN public.user_sessions us ON us.user_id = up.credential_user_id
  WHERE up.credential_user_id = v_user
  AND us.session_token = p_session_token
  LIMIT 1;

  -- Return results
  RETURN QUERY SELECT TRUE, v_user_id, v_name, v_email, v_role, v_expires;
END;
$$;

COMMENT ON FUNCTION public.validate_session_server_side IS 'Server-side session validation for ProtectedRoute. Returns user details if session is valid.';