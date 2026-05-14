-- Fix control flow bug in get_users_with_companies
-- The function was falling through to the RAISE EXCEPTION even after returning data

DROP FUNCTION IF EXISTS public.get_users_with_companies(TEXT);

CREATE OR REPLACE FUNCTION public.get_users_with_companies(session_token TEXT)
RETURNS TABLE(
  id UUID,
  name TEXT,
  email TEXT,
  phone TEXT,
  role TEXT,
  location_id UUID,
  permissions JSONB,
  is_active BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  credential_user_id TEXT,
  source TEXT,
  company_id UUID,
  company_name TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user_id UUID;
  v_user_role TEXT;
  v_user_company_id UUID;
  v_user_permissions JSONB;
BEGIN
  -- Validate session and get user info
  SELECT uc.id, uc.role, uc.company_id, uc.permissions
  INTO v_user_id, v_user_role, v_user_company_id, v_user_permissions
  FROM user_credentials uc
  INNER JOIN user_sessions us ON us.user_id = uc.id
  WHERE us.session_token = get_users_with_companies.session_token
    AND us.expires_at > NOW()
    AND uc.is_active = true;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired session';
  END IF;

  -- Super admin sees all users across all companies
  IF v_user_role = 'super_admin' THEN
    RETURN QUERY
    SELECT 
      uc.id,
      uc.name,
      uc.email,
      uc.phone,
      uc.role,
      uc.location_id,
      uc.permissions,
      uc.is_active,
      uc.created_at,
      uc.updated_at,
      uc.user_id AS credential_user_id,
      'credential'::TEXT AS source,
      uc.company_id,
      c.name AS company_name
    FROM user_credentials uc
    LEFT JOIN companies c ON c.id = uc.company_id
    ORDER BY uc.created_at DESC;
    RETURN;  -- Exit function after returning data
  END IF;

  -- Owner or users with can_manage_users permission see their company's users
  IF v_user_role = 'owner' OR (v_user_permissions->>'can_manage_users')::BOOLEAN = true THEN
    IF v_user_company_id IS NULL THEN
      RAISE EXCEPTION 'User has no company assigned';
    END IF;

    RETURN QUERY
    SELECT 
      uc.id,
      uc.name,
      uc.email,
      uc.phone,
      uc.role,
      uc.location_id,
      uc.permissions,
      uc.is_active,
      uc.created_at,
      uc.updated_at,
      uc.user_id AS credential_user_id,
      'credential'::TEXT AS source,
      uc.company_id,
      c.name AS company_name
    FROM user_credentials uc
    LEFT JOIN companies c ON c.id = uc.company_id
    WHERE uc.company_id = v_user_company_id
    ORDER BY uc.created_at DESC;
    RETURN;  -- Exit function after returning data
  END IF;

  -- Only reaches here if not authorized
  RAISE EXCEPTION 'Unauthorized to view users';
END;
$$;