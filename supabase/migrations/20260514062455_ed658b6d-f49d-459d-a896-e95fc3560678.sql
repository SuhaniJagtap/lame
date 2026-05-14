CREATE OR REPLACE FUNCTION public.get_custom_profile(p_user_identifier text, p_session_token text)
 RETURNS TABLE(id uuid, name text, email text, role text, phone text, location_id uuid, permissions jsonb, is_active boolean, credential_user_id text, company_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user_uuid UUID;
  v_company_id UUID;
  v_identifier TEXT;
BEGIN
  v_identifier := lower(btrim(COALESCE(p_user_identifier, '')));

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

  -- Primary path: company credential users
  IF v_company_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.user_credentials uc
    WHERE uc.user_uuid = v_user_uuid
      AND uc.company_id = v_company_id
  ) THEN
    RETURN QUERY
    SELECT
      u.id,
      COALESCE(up.name, u.full_name) AS name,
      COALESCE(up.email, u.email, uc.email) AS email,
      COALESCE(
        (
          SELECT r.name
          FROM public.user_roles ur
          JOIN public.roles r ON r.id = ur.role_id
          WHERE ur.user_id = u.id
            AND (ur.company_id = v_company_id OR ur.company_id IS NULL)
          ORDER BY CASE r.name
            WHEN 'owner' THEN 1
            WHEN 'manager' THEN 2
            WHEN 'fleet_manager' THEN 3
            WHEN 'compliance_officer' THEN 4
            WHEN 'technician' THEN 5
            WHEN 'driver' THEN 6
            WHEN 'super_admin' THEN 7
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
    LEFT JOIN public.user_profiles up ON lower(up.credential_user_id) = lower(uc.user_id)
    WHERE uc.user_uuid = v_user_uuid
      AND uc.company_id = v_company_id
      AND (
        v_identifier = ''
        OR lower(uc.user_id) = v_identifier
      )
    LIMIT 1;

    RETURN;
  END IF;

  -- Fallback path: global system admins
  RETURN QUERY
  SELECT
    sa.id,
    sa.full_name AS name,
    sa.email,
    COALESCE(NULLIF(sa.role, ''), 'super_admin') AS role,
    NULL::TEXT AS phone,
    NULL::UUID AS location_id,
    '{}'::jsonb AS permissions,
    sa.is_active,
    lower(split_part(sa.email, '@', 1))::text AS credential_user_id,
    NULL::UUID AS company_id
  FROM public.system_admins sa
  WHERE sa.id = v_user_uuid
    AND sa.is_active = true
    AND sa.deleted_at IS NULL
    AND (
      v_identifier = ''
      OR lower(split_part(sa.email, '@', 1)) = v_identifier
      OR lower(sa.email) = v_identifier
    )
  LIMIT 1;
END;
$function$;