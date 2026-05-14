-- Robust get_users_with_companies: works for all companies (existing and future)
-- - Validates session
-- - Derives role, company_id, and permissions from user_profiles first, then falls back to user_credentials
-- - Authorizes: super_admin (all), owner (company), or users with can_manage_users permission (company)
-- - Never references non-existent enum values (e.g., system_admin)
-- - Returns profiles plus credential-only users (no profile yet), filtered by company when needed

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
  v_role user_role;
  v_company_id UUID;
  v_permissions JSONB := '{}'::jsonb;
  v_filter_company_id UUID;
BEGIN
  -- 1) Validate session
  SELECT t.user_id, t.is_valid INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_is_valid OR v_user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- 2) Pull role/company/permissions from profile (primary source)
  SELECT up.role, up.company_id, COALESCE(up.permissions, '{}'::jsonb)
  INTO v_role, v_company_id, v_permissions
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user_id AND up.is_active = true
  ORDER BY up.created_at DESC
  LIMIT 1;

  -- 3) Fallback to credentials if profile not found
  IF v_role IS NULL THEN
    SELECT uc.role, uc.company_id, COALESCE(uc.permissions, '{}'::jsonb)
    INTO v_role, v_company_id, v_permissions
    FROM public.user_credentials uc
    WHERE uc.user_id = v_user_id AND uc.is_active = true
    ORDER BY uc.created_at DESC
    LIMIT 1;
  END IF;

  IF v_role IS NULL THEN
    RAISE EXCEPTION 'User not found or unauthorized';
  END IF;

  -- 4) Authorization
  IF v_role NOT IN ('super_admin', 'owner')
     AND COALESCE((v_permissions->>'can_manage_users')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Unauthorized to view users';
  END IF;

  -- 5) Compute company filter (super_admin sees all)
  v_filter_company_id := CASE WHEN v_role = 'super_admin' THEN NULL ELSE v_company_id END;

  -- 6) Return profile-based users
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
    c.name AS company_name,
    up.created_at,
    up.updated_at,
    'profile'::TEXT AS source
  FROM public.user_profiles up
  LEFT JOIN public.companies c ON c.id = up.company_id
  WHERE (
    v_role = 'super_admin'
    OR (v_filter_company_id IS NOT NULL AND up.company_id = v_filter_company_id)
  )
  ORDER BY up.created_at DESC;

  -- 7) Include credential-only users (no profile yet)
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
    uc.user_id AS credential_user_id,
    uc.company_id,
    c.name AS company_name,
    uc.created_at,
    uc.updated_at,
    'credential'::TEXT AS source
  FROM public.user_credentials uc
  LEFT JOIN public.companies c ON c.id = uc.company_id
  WHERE (
    v_role = 'super_admin'
    OR (v_filter_company_id IS NOT NULL AND uc.company_id = v_filter_company_id)
  )
  AND NOT EXISTS (
    SELECT 1 FROM public.user_profiles up2
    WHERE up2.credential_user_id = uc.user_id
  )
  ORDER BY uc.created_at DESC;
END;
$$;

COMMENT ON FUNCTION public.get_users_with_companies IS 'Returns users for the current company (owner/can_manage_users) or all (super_admin). Robustly derives role/company from profiles with credentials fallback, ensuring it works for all companies present and future.';