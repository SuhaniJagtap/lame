-- Support super admin credential login through custom auth RPCs
-- Root cause: verify/create/profile RPCs only supported user_credentials, while super admins live in system_admins.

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

    IF v_normalized_user_id = '' OR input_password IS NULL THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID;
        RETURN;
    END IF;

    -- Primary path: credential users
    SELECT 
        uc.password_hash,
        uc.user_uuid,
        uc.company_id
    INTO 
        stored_hash,
        v_user_uuid,
        v_company_id
    FROM public.user_credentials uc
    WHERE lower(btrim(uc.user_id)) = v_normalized_user_id
      AND uc.is_active = true
    LIMIT 1;

    -- Fallback path: system admins can sign in with either email or email local-part (e.g. 'superadmin')
    IF stored_hash IS NULL THEN
      SELECT
        sa.password_hash,
        sa.id,
        NULL::UUID
      INTO
        stored_hash,
        v_user_uuid,
        v_company_id
      FROM public.system_admins sa
      WHERE sa.is_active = true
        AND sa.deleted_at IS NULL
        AND (sa.locked_until IS NULL OR sa.locked_until <= now())
        AND (
          lower(btrim(sa.email)) = v_normalized_user_id
          OR lower(split_part(sa.email, '@', 1)) = v_normalized_user_id
        )
      LIMIT 1;
    END IF;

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

    IF v_normalized_user_id = '' THEN
      RAISE EXCEPTION 'User not found';
    END IF;

    -- Primary path: credential users
    SELECT uc.user_id, uc.user_uuid, uc.company_id
    INTO v_canonical_user_id, v_user_uuid, v_company_id
    FROM public.user_credentials uc
    WHERE lower(btrim(uc.user_id)) = v_normalized_user_id
      AND uc.is_active = true
    LIMIT 1;

    -- Fallback path: system admins
    IF v_user_uuid IS NULL THEN
      SELECT
        lower(split_part(sa.email, '@', 1)),
        sa.id,
        NULL::UUID
      INTO
        v_canonical_user_id,
        v_user_uuid,
        v_company_id
      FROM public.system_admins sa
      WHERE sa.is_active = true
        AND sa.deleted_at IS NULL
        AND (sa.locked_until IS NULL OR sa.locked_until <= now())
        AND (
          lower(btrim(sa.email)) = v_normalized_user_id
          OR lower(split_part(sa.email, '@', 1)) = v_normalized_user_id
        )
      LIMIT 1;
    END IF;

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