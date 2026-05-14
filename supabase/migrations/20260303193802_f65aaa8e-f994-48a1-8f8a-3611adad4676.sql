-- Fix credential auth to be case-insensitive and robust across all active users
-- 1) Verify password against normalized user_id and only active credentials
CREATE OR REPLACE FUNCTION public.verify_user_password(input_user_id text, input_password text)
RETURNS TABLE(is_valid boolean, user_uuid uuid, company_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
    stored_hash TEXT;
    v_user_uuid UUID;
    v_company_id UUID;
    v_normalized_user_id TEXT;
BEGIN
    v_normalized_user_id := lower(btrim(COALESCE(input_user_id, '')));

    SELECT 
        uc.password_hash,
        uc.user_uuid,
        uc.company_id
    INTO 
        stored_hash,
        v_user_uuid,
        v_company_id
    FROM public.user_credentials uc
    WHERE lower(uc.user_id) = v_normalized_user_id
      AND uc.is_active = true
    LIMIT 1;

    IF stored_hash IS NULL THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID;
        RETURN;
    END IF;

    IF crypt(input_password, stored_hash) = stored_hash THEN
        RETURN QUERY SELECT TRUE, v_user_uuid, v_company_id;
    ELSE
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID;
    END IF;
END;
$function$;

-- 2) Create session using normalized lookup and store canonical credential user_id
CREATE OR REPLACE FUNCTION public.create_user_session(input_user_id text)
RETURNS TABLE(session_token text, user_uuid uuid, company_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
    v_user_uuid UUID;
    v_company_id UUID;
    v_token TEXT;
    v_normalized_user_id TEXT;
    v_canonical_user_id TEXT;
BEGIN
    v_normalized_user_id := lower(btrim(COALESCE(input_user_id, '')));

    SELECT uc.user_id, uc.user_uuid, uc.company_id
    INTO v_canonical_user_id, v_user_uuid, v_company_id
    FROM public.user_credentials uc
    WHERE lower(uc.user_id) = v_normalized_user_id
      AND uc.is_active = true
    LIMIT 1;

    IF v_user_uuid IS NULL THEN
        RAISE EXCEPTION 'User not found';
    END IF;

    v_token := encode(extensions.gen_random_bytes(32), 'hex');

    INSERT INTO public.user_sessions (
        id,
        user_id,
        session_token,
        user_id_uuid,
        company_id,
        expires_at,
        created_at
    )
    VALUES (
        gen_random_uuid(),
        v_canonical_user_id,
        v_token,
        v_user_uuid,
        v_company_id,
        now() + interval '24 hours',
        now()
    );

    RETURN QUERY SELECT v_token, v_user_uuid, v_company_id;
END;
$function$;

-- 3) Resolve profile by normalized credential identifier to avoid case mismatch lockouts
CREATE OR REPLACE FUNCTION public.get_custom_profile(p_user_identifier text, p_session_token text)
RETURNS TABLE(id uuid, name text, email text, role text, phone text, location_id uuid, permissions jsonb, is_active boolean, credential_user_id text, company_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
  LEFT JOIN public.user_profiles up ON lower(up.credential_user_id) = lower(uc.user_id)
  WHERE uc.user_uuid = v_user_uuid
    AND uc.company_id = v_company_id
    AND (
      p_user_identifier IS NULL
      OR btrim(p_user_identifier) = ''
      OR lower(uc.user_id) = lower(btrim(p_user_identifier))
    )
  LIMIT 1;
END;
$function$;

-- 4) Make server-side session validation joins resilient to identifier casing
CREATE OR REPLACE FUNCTION public.validate_session_server_side(p_session_token text)
RETURNS TABLE(is_valid boolean, user_id uuid, user_name text, user_email text, user_role user_role, expires_at timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
  LEFT JOIN public.user_credentials uc ON lower(uc.user_id) = lower(us.user_id)
  LEFT JOIN public.user_profiles up ON lower(up.credential_user_id) = lower(us.user_id)
  WHERE us.session_token = p_session_token
  ORDER BY us.created_at DESC NULLS LAST
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY
    SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::user_role, NULL::TIMESTAMPTZ;
  END IF;
END;
$function$;