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
  created_at timestamp with time zone,
  updated_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_session_user text;
  v_is_valid boolean;
  v_session_company_id uuid;
  v_session_role user_role;
  v_session_permissions jsonb := '{}'::jsonb;
BEGIN
  SELECT t.user_id, t.is_valid, t.company_id
  INTO v_session_user, v_is_valid, v_session_company_id
  FROM public.validate_session_token(session_token) AS t;

  IF COALESCE(v_is_valid, false) = false OR v_session_user IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  IF public.is_super_admin_user_identifier(v_session_user) THEN
    RETURN QUERY
    SELECT
      uc.id,
      uc.user_id,
      uc.email,
      uc.name,
      uc.phone,
      uc.role,
      NULL::uuid AS location_id,
      uc.permissions,
      uc.is_active,
      uc.created_by,
      uc.created_at,
      uc.updated_at
    FROM public.user_credentials uc
    ORDER BY uc.created_at DESC;
    RETURN;
  END IF;

  SELECT uc.role, uc.company_id, COALESCE(uc.permissions, '{}'::jsonb)
  INTO v_session_role, v_session_company_id, v_session_permissions
  FROM public.user_credentials uc
  WHERE lower(btrim(uc.user_id)) = lower(btrim(v_session_user))
    AND uc.is_active = true
  ORDER BY uc.updated_at DESC NULLS LAST, uc.created_at DESC
  LIMIT 1;

  IF v_session_role IS NULL THEN
    SELECT up.role, up.company_id, COALESCE(up.permissions, '{}'::jsonb)
    INTO v_session_role, v_session_company_id, v_session_permissions
    FROM public.user_profiles up
    WHERE lower(btrim(up.credential_user_id)) = lower(btrim(v_session_user))
      AND up.is_active = true
    ORDER BY up.updated_at DESC NULLS LAST, up.created_at DESC
    LIMIT 1;
  END IF;

  IF v_session_role IS NULL THEN
    RAISE EXCEPTION 'Unauthorized to view user credentials';
  END IF;

  IF NOT (
    v_session_role = ANY (ARRAY['owner'::user_role, 'manager'::user_role])
    OR COALESCE((v_session_permissions->>'can_manage_users')::boolean, false)
  ) THEN
    RAISE EXCEPTION 'Unauthorized to view user credentials';
  END IF;

  IF v_session_company_id IS NULL THEN
    RAISE EXCEPTION 'User has no company assigned';
  END IF;

  RETURN QUERY
  SELECT
    uc.id,
    uc.user_id,
    uc.email,
    uc.name,
    uc.phone,
    uc.role,
    NULL::uuid AS location_id,
    uc.permissions,
    uc.is_active,
    uc.created_by,
    uc.created_at,
    uc.updated_at
  FROM public.user_credentials uc
  WHERE uc.company_id = v_session_company_id
  ORDER BY uc.created_at DESC;
END;
$function$;