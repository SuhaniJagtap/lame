-- Drop existing function if it exists
DROP FUNCTION IF EXISTS public.get_user_profiles(text);

-- Create RPC function to get user profiles with session authentication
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
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  company_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user_id text;
  v_is_valid boolean;
  v_user_role user_role;
  v_company_id uuid;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get the session user's role and company
  SELECT up.role, uc.company_id INTO v_user_role, v_company_id
  FROM public.user_profiles up
  LEFT JOIN public.user_credentials uc ON uc.user_id = up.credential_user_id
  WHERE up.credential_user_id = v_user_id
    AND up.is_active = true
  LIMIT 1;

  -- Super admins see all users, others see only their company users
  IF v_user_role = 'super_admin' THEN
    RETURN QUERY
    SELECT 
      up.id,
      up.user_id,
      up.email,
      up.name,
      up.phone,
      up.role,
      up.location_id,
      up.permissions,
      up.is_active,
      up.credential_user_id,
      up.created_at,
      up.updated_at,
      uc.company_id
    FROM public.user_profiles up
    LEFT JOIN public.user_credentials uc ON uc.user_id = up.credential_user_id
    ORDER BY up.created_at DESC;
  ELSE
    RETURN QUERY
    SELECT 
      up.id,
      up.user_id,
      up.email,
      up.name,
      up.phone,
      up.role,
      up.location_id,
      up.permissions,
      up.is_active,
      up.credential_user_id,
      up.created_at,
      up.updated_at,
      uc.company_id
    FROM public.user_profiles up
    LEFT JOIN public.user_credentials uc ON uc.user_id = up.credential_user_id
    WHERE uc.company_id = v_company_id
    ORDER BY up.created_at DESC;
  END IF;
END;
$$;

-- Create RPC function to update user permissions
CREATE OR REPLACE FUNCTION public.update_user_permissions(
  session_token text,
  target_user_id uuid,
  new_permissions jsonb
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user_id text;
  v_is_valid boolean;
  v_user_role user_role;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get the session user's role
  SELECT up.role INTO v_user_role
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user_id
    AND up.is_active = true
  LIMIT 1;

  -- Only super_admin, owner, and manager can update permissions
  IF v_user_role NOT IN ('super_admin', 'owner', 'manager') THEN
    RAISE EXCEPTION 'Unauthorized to update user permissions';
  END IF;

  -- Update permissions
  UPDATE public.user_profiles
  SET 
    permissions = new_permissions,
    updated_at = now()
  WHERE id = target_user_id;

  RETURN FOUND;
END;
$$;

-- Create RPC function to get user sessions
CREATE OR REPLACE FUNCTION public.get_user_sessions(p_session_token text)
RETURNS TABLE(
  id uuid,
  user_id text,
  token text,
  created_at timestamp with time zone,
  expires_at timestamp with time zone,
  last_accessed timestamp with time zone,
  user_name text,
  user_email text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user_id text;
  v_is_valid boolean;
  v_user_role user_role;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user_id, v_is_valid
  FROM public.validate_session_token(p_session_token) AS t;
  
  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get the session user's role
  SELECT up.role INTO v_user_role
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user_id
    AND up.is_active = true
  LIMIT 1;

  -- Only super_admin, owner, and manager can view all sessions
  IF v_user_role IN ('super_admin', 'owner', 'manager') THEN
    RETURN QUERY
    SELECT 
      us.id,
      us.user_id,
      us.session_token as token,
      us.created_at,
      us.expires_at,
      us.last_accessed,
      up.name as user_name,
      up.email as user_email
    FROM public.user_sessions us
    LEFT JOIN public.user_profiles up ON up.credential_user_id = us.user_id
    WHERE us.expires_at > now()
    ORDER BY us.last_accessed DESC;
  ELSE
    -- Regular users see only their own sessions
    RETURN QUERY
    SELECT 
      us.id,
      us.user_id,
      us.session_token as token,
      us.created_at,
      us.expires_at,
      us.last_accessed,
      up.name as user_name,
      up.email as user_email
    FROM public.user_sessions us
    LEFT JOIN public.user_profiles up ON up.credential_user_id = us.user_id
    WHERE us.user_id = v_user_id
      AND us.expires_at > now()
    ORDER BY us.last_accessed DESC;
  END IF;
END;
$$;

-- Create RPC function to revoke a user session
CREATE OR REPLACE FUNCTION public.revoke_user_session(
  session_token text,
  target_session_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user_id text;
  v_is_valid boolean;
  v_user_role user_role;
  v_target_user_id text;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get the session user's role
  SELECT up.role INTO v_user_role
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user_id
    AND up.is_active = true
  LIMIT 1;

  -- Get the target session's user_id
  SELECT user_id INTO v_target_user_id
  FROM public.user_sessions
  WHERE id = target_session_id;

  -- Users can revoke their own sessions, admins can revoke any session
  IF v_user_role NOT IN ('super_admin', 'owner', 'manager') AND v_target_user_id != v_user_id THEN
    RAISE EXCEPTION 'Unauthorized to revoke this session';
  END IF;

  -- Delete the session
  DELETE FROM public.user_sessions
  WHERE id = target_session_id;

  RETURN FOUND;
END;
$$;