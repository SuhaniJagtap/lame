CREATE OR REPLACE FUNCTION public.get_users_with_companies(session_token text)
RETURNS TABLE(
  id uuid,
  name text,
  email text,
  phone text,
  role text,
  location_id uuid,
  permissions jsonb,
  is_active boolean,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  credential_user_id text,
  source text,
  company_id uuid,
  company_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_session_user text;
  v_is_valid boolean;
  v_session_company_id uuid;
  v_session_role text;
  v_session_permissions jsonb := '{}'::jsonb;
BEGIN
  SELECT t.user_id, t.is_valid, t.company_id
  INTO v_session_user, v_is_valid, v_session_company_id
  FROM public.validate_session_token(session_token) AS t;

  IF COALESCE(v_is_valid, false) = false OR v_session_user IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired session';
  END IF;

  IF public.is_super_admin_user_identifier(v_session_user) THEN
    RETURN QUERY
    SELECT
      uc.id,
      uc.name,
      uc.email,
      uc.phone,
      uc.role::text,
      NULL::uuid AS location_id,
      uc.permissions,
      uc.is_active,
      uc.created_at,
      uc.updated_at,
      uc.user_id AS credential_user_id,
      'credential'::text AS source,
      uc.company_id,
      c.name AS company_name
    FROM public.user_credentials uc
    LEFT JOIN public.companies c ON c.id = uc.company_id
    ORDER BY uc.created_at DESC;
    RETURN;
  END IF;

  SELECT uc.role::text, uc.company_id, COALESCE(uc.permissions, '{}'::jsonb)
  INTO v_session_role, v_session_company_id, v_session_permissions
  FROM public.user_credentials uc
  WHERE lower(btrim(uc.user_id)) = lower(btrim(v_session_user))
    AND uc.is_active = true
  ORDER BY uc.updated_at DESC NULLS LAST, uc.created_at DESC
  LIMIT 1;

  IF v_session_role IS NULL THEN
    SELECT up.role::text, up.company_id, COALESCE(up.permissions, '{}'::jsonb)
    INTO v_session_role, v_session_company_id, v_session_permissions
    FROM public.user_profiles up
    WHERE lower(btrim(up.credential_user_id)) = lower(btrim(v_session_user))
      AND up.is_active = true
    ORDER BY up.updated_at DESC NULLS LAST, up.created_at DESC
    LIMIT 1;
  END IF;

  IF v_session_role IS NULL THEN
    RAISE EXCEPTION 'Unauthorized to view users';
  END IF;

  IF v_session_role = 'owner' OR COALESCE((v_session_permissions->>'can_manage_users')::boolean, false) THEN
    IF v_session_company_id IS NULL THEN
      RAISE EXCEPTION 'User has no company assigned';
    END IF;

    RETURN QUERY
    SELECT
      uc.id,
      uc.name,
      uc.email,
      uc.phone,
      uc.role::text,
      NULL::uuid AS location_id,
      uc.permissions,
      uc.is_active,
      uc.created_at,
      uc.updated_at,
      uc.user_id AS credential_user_id,
      'credential'::text AS source,
      uc.company_id,
      c.name AS company_name
    FROM public.user_credentials uc
    LEFT JOIN public.companies c ON c.id = uc.company_id
    WHERE uc.company_id = v_session_company_id
    ORDER BY uc.created_at DESC;
    RETURN;
  END IF;

  RAISE EXCEPTION 'Unauthorized to view users';
END;
$function$;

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
      uc.location_id,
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
    uc.location_id,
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

CREATE OR REPLACE FUNCTION public.update_user_credential(session_token text, old_user_id text, input_data jsonb)
RETURNS TABLE(
  id uuid,
  user_id text,
  email text,
  name text,
  phone text,
  role user_role,
  is_active boolean,
  company_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_session_user_id text;
  v_is_valid boolean;
  v_user_role user_role;
  v_user_permissions jsonb := '{}'::jsonb;
  v_user_company_id uuid;
  v_target_company_id uuid;
  v_new_user_id text;
  v_new_password text;
  v_is_super_admin boolean := false;
BEGIN
  SELECT t.user_id, t.is_valid
  INTO v_session_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;

  IF COALESCE(v_is_valid, false) = false OR v_session_user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  v_is_super_admin := public.is_super_admin_user_identifier(v_session_user_id);

  IF NOT v_is_super_admin THEN
    SELECT up.role, up.company_id, COALESCE(up.permissions, '{}'::jsonb)
    INTO v_user_role, v_user_company_id, v_user_permissions
    FROM public.user_profiles up
    WHERE lower(btrim(up.credential_user_id)) = lower(btrim(v_session_user_id))
      AND up.is_active = true
    ORDER BY up.updated_at DESC NULLS LAST, up.created_at DESC
    LIMIT 1;

    IF v_user_role IS NULL THEN
      SELECT uc.role, uc.company_id, COALESCE(uc.permissions, '{}'::jsonb)
      INTO v_user_role, v_user_company_id, v_user_permissions
      FROM public.user_credentials uc
      WHERE lower(btrim(uc.user_id)) = lower(btrim(v_session_user_id))
        AND uc.is_active = true
      ORDER BY uc.updated_at DESC NULLS LAST, uc.created_at DESC
      LIMIT 1;
    END IF;

    IF NOT (
      v_user_role = ANY (ARRAY['owner'::user_role, 'manager'::user_role])
      OR COALESCE((v_user_permissions->>'can_manage_users')::boolean, false)
    ) THEN
      RAISE EXCEPTION 'Unauthorized to update user credentials';
    END IF;

    SELECT uc.company_id
    INTO v_target_company_id
    FROM public.user_credentials uc
    WHERE lower(btrim(uc.user_id)) = lower(btrim(old_user_id))
    LIMIT 1;

    IF v_target_company_id IS NULL THEN
      RAISE EXCEPTION 'User credential not found';
    END IF;

    IF v_user_company_id IS NULL OR v_target_company_id <> v_user_company_id THEN
      RAISE EXCEPTION 'Unauthorized to update users outside your company';
    END IF;
  END IF;

  v_new_user_id := NULLIF(input_data->>'user_id', '');
  v_new_password := NULLIF(input_data->>'password', '');

  IF v_new_user_id IS NOT NULL AND lower(btrim(v_new_user_id)) <> lower(btrim(old_user_id)) THEN
    IF EXISTS (
      SELECT 1
      FROM public.user_credentials uc
      WHERE lower(btrim(uc.user_id)) = lower(btrim(v_new_user_id))
    ) THEN
      RAISE EXCEPTION 'User ID already exists';
    END IF;
  END IF;

  DELETE FROM public.user_sessions us
  WHERE lower(btrim(us.user_id)) = lower(btrim(old_user_id));

  UPDATE public.user_credentials
  SET
    email = COALESCE(NULLIF(input_data->>'email', ''), user_credentials.email),
    name = COALESCE(NULLIF(input_data->>'name', ''), user_credentials.name),
    phone = COALESCE(input_data->>'phone', user_credentials.phone),
    role = COALESCE((input_data->>'role')::user_role, user_credentials.role),
    is_active = COALESCE((input_data->>'is_active')::boolean, user_credentials.is_active),
    password_hash = CASE
      WHEN v_new_password IS NOT NULL THEN extensions.crypt(v_new_password, extensions.gen_salt('bf'))
      ELSE user_credentials.password_hash
    END,
    updated_at = now()
  WHERE lower(btrim(user_credentials.user_id)) = lower(btrim(old_user_id));

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User credential not found';
  END IF;

  IF v_new_user_id IS NOT NULL AND lower(btrim(v_new_user_id)) <> lower(btrim(old_user_id)) THEN
    UPDATE public.user_credentials
    SET
      user_id = v_new_user_id,
      updated_at = now()
    WHERE lower(btrim(user_credentials.user_id)) = lower(btrim(old_user_id));

    UPDATE public.user_profiles
    SET
      credential_user_id = v_new_user_id,
      updated_at = now()
    WHERE lower(btrim(user_profiles.credential_user_id)) = lower(btrim(old_user_id));
  END IF;

  UPDATE public.user_profiles
  SET
    email = COALESCE(NULLIF(input_data->>'email', ''), user_profiles.email),
    name = COALESCE(NULLIF(input_data->>'name', ''), user_profiles.name),
    phone = COALESCE(input_data->>'phone', user_profiles.phone),
    role = COALESCE((input_data->>'role')::user_role, user_profiles.role),
    is_active = COALESCE((input_data->>'is_active')::boolean, user_profiles.is_active),
    updated_at = now()
  WHERE lower(btrim(user_profiles.credential_user_id)) = lower(btrim(COALESCE(v_new_user_id, old_user_id)));

  RETURN QUERY
  SELECT
    uc.id,
    uc.user_id,
    uc.email,
    uc.name,
    uc.phone,
    uc.role,
    uc.is_active,
    uc.company_id
  FROM public.user_credentials uc
  WHERE lower(btrim(uc.user_id)) = lower(btrim(COALESCE(v_new_user_id, old_user_id)));
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_custom_profile(user_identifier text, session_token text, updates jsonb)
RETURNS TABLE(
  id uuid,
  user_id uuid,
  email text,
  name text,
  phone text,
  role user_role,
  location_id uuid,
  permissions jsonb,
  is_active boolean,
  credential_user_id text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_session_user_id text;
  v_is_valid boolean;
  v_identifier text;
  target_rec public.user_profiles%ROWTYPE;
  session_role user_role;
  v_is_super_admin boolean := false;
  allowed boolean := false;
BEGIN
  v_identifier := lower(btrim(COALESCE(user_identifier, '')));

  SELECT t.user_id, t.is_valid
  INTO v_session_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;

  IF COALESCE(v_is_valid, false) = false OR v_session_user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  SELECT *
  INTO target_rec
  FROM public.user_profiles up
  WHERE (
    lower(btrim(COALESCE(up.credential_user_id, ''))) = v_identifier
    OR lower(btrim(COALESCE(up.email, ''))) = v_identifier
    OR up.user_id::text = user_identifier
  )
  ORDER BY up.updated_at DESC NULLS LAST, up.created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found for identifier %', user_identifier;
  END IF;

  SELECT up.role
  INTO session_role
  FROM public.user_profiles up
  WHERE lower(btrim(up.credential_user_id)) = lower(btrim(v_session_user_id))
  ORDER BY up.updated_at DESC NULLS LAST, up.created_at DESC
  LIMIT 1;

  v_is_super_admin := public.is_super_admin_user_identifier(v_session_user_id);

  allowed := v_is_super_admin
    OR session_role = ANY (ARRAY['owner'::user_role, 'manager'::user_role])
    OR lower(btrim(COALESCE(target_rec.credential_user_id, ''))) = lower(btrim(v_session_user_id))
    OR target_rec.user_id::text = v_session_user_id
    OR lower(btrim(COALESCE(target_rec.email, ''))) = lower(btrim(v_session_user_id));

  IF NOT allowed THEN
    RAISE EXCEPTION 'Unauthorized to update this profile';
  END IF;

  UPDATE public.user_profiles up
  SET
    name = COALESCE(updates->>'name', up.name),
    email = COALESCE(updates->>'email', up.email),
    phone = COALESCE(updates->>'phone', up.phone),
    role = COALESCE((updates->>'role')::user_role, up.role),
    location_id = COALESCE(NULLIF(updates->>'location_id', '')::uuid, up.location_id),
    permissions = COALESCE(updates->'permissions', up.permissions),
    is_active = COALESCE((updates->>'is_active')::boolean, up.is_active),
    updated_at = now()
  WHERE up.id = target_rec.id
  RETURNING
    up.id,
    up.user_id,
    up.email,
    up.name,
    up.phone,
    up.role,
    up.location_id,
    up.permissions,
    up.is_active,
    up.credential_user_id,
    up.created_at,
    up.updated_at
  INTO
    id,
    user_id,
    email,
    name,
    phone,
    role,
    location_id,
    permissions,
    is_active,
    credential_user_id,
    created_at,
    updated_at;

  RETURN;
END;
$function$;