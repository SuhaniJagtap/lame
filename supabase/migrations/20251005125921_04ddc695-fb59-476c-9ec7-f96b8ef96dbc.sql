-- Fix get_users_with_companies RPC to work with new security model
-- Allow owners and users with can_manage_users permission to view users in their company
-- ============================================================================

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
    RAISE EXCEPTION 'Invalid or expired session';
  END IF;

  -- Get user's role, company, and permissions
  SELECT 
    COALESCE(ur.role, up.role),
    up.company_id,
    up.permissions
  INTO v_user_role, v_user_company_id, v_permissions
  FROM public.user_profiles up
  LEFT JOIN public.user_roles ur ON ur.user_id = up.user_id
  WHERE up.credential_user_id = v_user_id
  LIMIT 1;

  -- Check authorization: must be owner, super_admin, system_admin, or have can_manage_users permission
  IF v_user_role NOT IN ('owner', 'super_admin', 'system_admin') 
     AND (v_permissions->>'can_manage_users')::boolean IS NOT TRUE THEN
    RAISE EXCEPTION 'Unauthorized to view all users';
  END IF;

  -- Return users from user_profiles
  RETURN QUERY
  SELECT 
    up.id,
    up.email,
    up.name,
    up.phone,
    COALESCE(ur.role, up.role) as role,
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
  LEFT JOIN public.user_roles ur ON ur.user_id = up.user_id
  LEFT JOIN public.companies c ON c.id = up.company_id
  WHERE 
    -- Super admins see all users, others see only their company
    (v_user_role IN ('super_admin', 'system_admin') OR up.company_id = v_user_company_id)
  ORDER BY up.created_at DESC;

  -- Also return users from user_credentials that might not be in profiles yet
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
  WHERE 
    -- Super admins see all users, others see only their company
    (v_user_role IN ('super_admin', 'system_admin') OR uc.company_id = v_user_company_id)
    -- Exclude users already in profiles
    AND NOT EXISTS (
      SELECT 1 FROM public.user_profiles up2 
      WHERE up2.credential_user_id = uc.user_id
    )
  ORDER BY uc.created_at DESC;
END;
$$;

COMMENT ON FUNCTION public.get_users_with_companies IS 'Fetches users with company information. Owners and users with can_manage_users permission can view users in their company. Super admins can view all users.';