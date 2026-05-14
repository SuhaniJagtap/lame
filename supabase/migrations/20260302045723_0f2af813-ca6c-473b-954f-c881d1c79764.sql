DROP FUNCTION IF EXISTS public.get_custom_profile(TEXT, TEXT);
DROP FUNCTION IF EXISTS public.validate_session_server_side(TEXT);

CREATE FUNCTION public.get_custom_profile(
  p_user_identifier TEXT,
  p_session_token TEXT
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  email TEXT,
  role TEXT,
  phone TEXT,
  location_id UUID,
  permissions JSONB,
  is_active BOOLEAN,
  credential_user_id TEXT,
  company_id UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_uuid UUID;
  v_company_id UUID;
BEGIN
  SELECT us.user_id_uuid, us.company_id
  INTO v_user_uuid, v_company_id
  FROM public.user_sessions us
  WHERE us.session_token = p_session_token
    AND us.expires_at > now()
  ORDER BY us.created_at DESC NULLS LAST
  LIMIT 1;

  IF v_user_uuid IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    u.id,
    COALESCE(up.name, u.full_name) AS name,
    COALESCE(up.email, u.email, uc.email) AS email,
    COALESCE(
      (
        SELECT ur.role::text
        FROM public.user_roles ur
        WHERE ur.user_id = u.id
          AND (ur.company_id = v_company_id OR ur.company_id IS NULL)
        ORDER BY CASE ur.role
          WHEN 'owner'::user_role THEN 1
          WHEN 'manager'::user_role THEN 2
          WHEN 'fleet_manager'::user_role THEN 3
          WHEN 'compliance_officer'::user_role THEN 4
          WHEN 'technician'::user_role THEN 5
          WHEN 'driver'::user_role THEN 6
          WHEN 'super_admin'::user_role THEN 7
          ELSE 99
        END
        LIMIT 1
      ),
      up.role::text,
      uc.role::text,
      u.role
    ) AS role,
    COALESCE(up.phone, u.phone, uc.phone) AS phone,
    NULL::UUID AS location_id,
    COALESCE(up.permissions, uc.permissions, '{}'::jsonb) AS permissions,
    COALESCE(up.is_active, uc.is_active, u.is_active, true) AS is_active,
    uc.user_id AS credential_user_id,
    COALESCE(up.company_id, uc.company_id, u.company_id) AS company_id
  FROM public.user_credentials uc
  JOIN public.users u ON u.id = uc.user_uuid
  LEFT JOIN public.user_profiles up ON up.credential_user_id = uc.user_id
  WHERE uc.user_uuid = v_user_uuid
    AND uc.company_id = v_company_id
    AND (
      p_user_identifier IS NULL
      OR btrim(p_user_identifier) = ''
      OR uc.user_id = p_user_identifier
    )
  LIMIT 1;
END;
$$;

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
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    (us.expires_at > now()) AS is_valid,
    us.user_id_uuid AS user_id,
    COALESCE(up.name, u.full_name) AS user_name,
    COALESCE(up.email, u.email, uc.email) AS user_email,
    COALESCE(
      (
        SELECT ur.role
        FROM public.user_roles ur
        WHERE ur.user_id = us.user_id_uuid
          AND (ur.company_id = us.company_id OR ur.company_id IS NULL)
        ORDER BY CASE ur.role
          WHEN 'owner'::user_role THEN 1
          WHEN 'manager'::user_role THEN 2
          WHEN 'fleet_manager'::user_role THEN 3
          WHEN 'compliance_officer'::user_role THEN 4
          WHEN 'technician'::user_role THEN 5
          WHEN 'driver'::user_role THEN 6
          WHEN 'super_admin'::user_role THEN 7
          ELSE 99
        END
        LIMIT 1
      ),
      up.role,
      uc.role,
      CASE
        WHEN u.role IN ('owner', 'manager', 'technician', 'fleet_manager', 'compliance_officer', 'driver', 'super_admin')
          THEN u.role::user_role
        ELSE NULL::user_role
      END
    ) AS user_role,
    us.expires_at
  FROM public.user_sessions us
  LEFT JOIN public.users u ON u.id = us.user_id_uuid
  LEFT JOIN public.user_credentials uc ON uc.user_id = us.user_id
  LEFT JOIN public.user_profiles up ON up.credential_user_id = us.user_id
  WHERE us.session_token = p_session_token
  ORDER BY us.created_at DESC NULLS LAST
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY
    SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::user_role, NULL::TIMESTAMPTZ;
  END IF;
END;
$$;