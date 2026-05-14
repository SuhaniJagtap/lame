-- Create a secure RPC to fetch user profiles using custom session tokens
CREATE OR REPLACE FUNCTION public.get_user_profiles(session_token text)
RETURNS TABLE(
  id uuid,
  user_id uuid,
  email text,
  name text,
  phone text,
  role user_role,
  location_id uuid,
  permissions jsonb,
  is_active boolean,
  credential_user_id text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_session_user text;
  v_is_valid boolean;
  v_session_role user_role;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid
  INTO v_session_user, v_is_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get the session user's role for authorization
  SELECT up.role INTO v_session_role
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_session_user
  ORDER BY up.created_at DESC
  LIMIT 1;

  -- Authorization: authenticated users can view profiles
  IF v_session_role IS NULL THEN
    RAISE EXCEPTION 'User profile not found for session user %', v_session_user;
  END IF;

  -- Return all user profiles
  RETURN QUERY
  SELECT up.id, up.user_id, up.email, up.name, up.phone, up.role, up.location_id,
         up.permissions, up.is_active, up.credential_user_id, up.created_at, up.updated_at
  FROM public.user_profiles up
  ORDER BY up.created_at DESC;
END;
$$;

-- Create a secure RPC to fetch user credentials using custom session tokens  
CREATE OR REPLACE FUNCTION public.get_user_credentials(session_token text)
RETURNS TABLE(
  id uuid,
  user_id text,
  email text,
  name text,
  phone text,
  role user_role,
  location_id uuid,
  permissions jsonb,
  is_active boolean,
  created_by uuid,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_session_user text;
  v_is_valid boolean;
  v_session_role user_role;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid
  INTO v_session_user, v_is_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get the session user's role for authorization
  SELECT up.role INTO v_session_role
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_session_user
  ORDER BY up.created_at DESC
  LIMIT 1;

  -- Authorization: only owners and managers can view credentials
  IF NOT (v_session_role = ANY(ARRAY['owner'::user_role, 'manager'::user_role])) THEN
    RAISE EXCEPTION 'Unauthorized to view user credentials';
  END IF;

  -- Return all user credentials (excluding password_hash)
  RETURN QUERY
  SELECT uc.id, uc.user_id, uc.email, uc.name, uc.phone, uc.role, uc.location_id,
         uc.permissions, uc.is_active, uc.created_by, uc.created_at, uc.updated_at
  FROM public.user_credentials uc
  ORDER BY uc.created_at DESC;
END;
$$;