-- Fix get_users_with_companies RPC to avoid enum cast errors and remove dependency on user_roles table
-- Root cause: user_role enum does not include 'system_admin', causing 22P02 on casts
-- Also remove COALESCE to user_roles.role which may be text and incompatible with user_role

DROP FUNCTION IF EXISTS public.get_users_with_companies(TEXT);

CREATE OR REPLACE FUNCTION public.get_users_with_companies(session_token TEXT)
RETURNS TABLE(
  id UUID,
  email TEXT,
  name TEXT,
  phone TEXT,
  role user_role,
  location_id UUID,
  permissions JSONB,
  is_active BOOLEAN,
  credential_user_id TEXT,
  company_id UUID,
  company_name TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  source TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user_id TEXT;
  v_is_valid BOOLEAN;
  v_user_role user_role;
  v_user_company_id UUID;
  v_permissions JSONB;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_is_valid OR v_user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Determine requesting user's role, company and permissions from profile
  SELECT up.role, up.company_id, up.permissions
  INTO v_user_role, v_user_company_id, v_permissions
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user_id
    AND up.is_active = true
  ORDER BY up.created_at DESC
  LIMIT 1;

  IF v_user_role IS NULL THEN
    RAISE EXCEPTION 'Profile not found for current session user';
  END IF;

  -- Authorization: owners or users with explicit permission can view company users; super_admin can view all
  IF v_user_role NOT IN ('owner', 'super_admin')
     AND COALESCE((v_permissions->>'can_manage_users')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Unauthorized to view users';
  END IF;

  -- Return users from user_profiles (authoritative source)
  RETURN QUERY
  SELECT 
    up.id,
    up.email,
    up.name,
    up.phone,
    up.role,
    up.location_id,
    up.permissions,
    up.is_active,
    up.credential_user_id,
    up.company_id,
    c.name as company_name,
    up.created_at,
    up.updated_at,
    'profile'::TEXT as source
  FROM public.user_profiles up
  LEFT JOIN public.companies c ON c.id = up.company_id
  WHERE (v_user_role = 'super_admin' OR up.company_id = v_user_company_id)
  ORDER BY up.created_at DESC;

  -- Also include credential rows that have no profile yet (to avoid missing users), filtered by company
  RETURN QUERY
  SELECT 
    uc.id,
    uc.email,
    uc.name,
    uc.phone,
    uc.role,
    uc.location_id,
    uc.permissions,
    uc.is_active,
    uc.user_id as credential_user_id,
    uc.company_id,
    c.name as company_name,
    uc.created_at,
    uc.updated_at,
    'credential'::TEXT as source
  FROM public.user_credentials uc
  LEFT JOIN public.companies c ON c.id = uc.company_id
  WHERE (v_user_role = 'super_admin' OR uc.company_id = v_user_company_id)
    AND NOT EXISTS (
      SELECT 1 FROM public.user_profiles up2
      WHERE up2.credential_user_id = uc.user_id
    )
  ORDER BY uc.created_at DESC;
END;
$$;

COMMENT ON FUNCTION public.get_users_with_companies IS 'Fetch users with company info. Owners or users with can_manage_users see their company; super_admin sees all. Avoids enum cast errors by not referencing system_admin.'
