-- Fix existing users without company_id by inheriting from their creator
UPDATE public.user_credentials uc
SET company_id = creator_company.company_id
FROM (
  SELECT uc2.id as creator_id, uc2.company_id
  FROM public.user_credentials uc2
  WHERE uc2.company_id IS NOT NULL
) as creator_company
WHERE uc.company_id IS NULL 
  AND uc.created_by IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.user_profiles up 
    WHERE up.user_id = uc.created_by 
    AND up.credential_user_id IN (
      SELECT user_id FROM public.user_credentials WHERE id = creator_company.creator_id
    )
  );

-- Alternative: Set company_id for users created by specific profiles
UPDATE public.user_credentials uc
SET company_id = up_creator.company_id,
    updated_at = now()
FROM public.user_profiles up_creator
WHERE uc.company_id IS NULL
  AND uc.created_by = up_creator.user_id
  AND up_creator.company_id IS NOT NULL;

-- Update get_users_with_companies to handle users without company (show to super_admin only)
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
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  source TEXT,
  company_id UUID,
  company_name TEXT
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
  v_user_permissions JSONB;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get role, company, and permissions from user_profiles
  SELECT up.role, up.company_id, up.permissions
  INTO v_user_role, v_user_company_id, v_user_permissions
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user_id
    AND up.is_active = true
  ORDER BY up.created_at DESC
  LIMIT 1;

  -- Fallback to user_credentials if not found in profiles
  IF v_user_role IS NULL THEN
    SELECT uc.role, uc.company_id, uc.permissions
    INTO v_user_role, v_user_company_id, v_user_permissions
    FROM public.user_credentials uc
    WHERE uc.user_id = v_user_id
      AND uc.is_active = true
    LIMIT 1;
  END IF;

  -- Check authorization
  IF v_user_role IS NULL THEN
    RAISE EXCEPTION 'User not found or inactive';
  END IF;

  -- Super admin sees all users
  IF v_user_role = 'super_admin' THEN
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
      up.created_at,
      up.updated_at,
      'profile'::TEXT as source,
      up.company_id,
      c.name as company_name
    FROM public.user_profiles up
    LEFT JOIN public.companies c ON c.id = up.company_id
    
    UNION ALL
    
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
      uc.created_at,
      uc.updated_at,
      'credential'::TEXT as source,
      uc.company_id,
      c.name as company_name
    FROM public.user_credentials uc
    LEFT JOIN public.companies c ON c.id = uc.company_id
    WHERE NOT EXISTS (
      SELECT 1 FROM public.user_profiles up2
      WHERE up2.credential_user_id = uc.user_id
    )
    ORDER BY created_at DESC;
  END IF;

  -- Owner or users with can_manage_users see their company users only
  IF v_user_role = 'owner' OR (v_user_permissions->>'can_manage_users')::BOOLEAN = true THEN
    IF v_user_company_id IS NULL THEN
      RAISE EXCEPTION 'User has no company assigned';
    END IF;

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
      up.created_at,
      up.updated_at,
      'profile'::TEXT as source,
      up.company_id,
      c.name as company_name
    FROM public.user_profiles up
    LEFT JOIN public.companies c ON c.id = up.company_id
    WHERE up.company_id = v_user_company_id
    
    UNION ALL
    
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
      uc.created_at,
      uc.updated_at,
      'credential'::TEXT as source,
      uc.company_id,
      c.name as company_name
    FROM public.user_credentials uc
    LEFT JOIN public.companies c ON c.id = uc.company_id
    WHERE uc.company_id = v_user_company_id
      AND NOT EXISTS (
        SELECT 1 FROM public.user_profiles up2
        WHERE up2.credential_user_id = uc.user_id
      )
    ORDER BY created_at DESC;
  ELSE
    RAISE EXCEPTION 'Unauthorized to view users';
  END IF;
END;
$$;

COMMENT ON FUNCTION public.get_users_with_companies IS 'Returns users with company info. Super admins see all users, owners/managers see only their company users.';