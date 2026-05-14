-- Create secure functions for custom-auth profile fetch/update using session tokens
-- Ensure project_id remains the first line in config.toml (no change needed here)

-- 1) Getter: get_custom_profile
CREATE OR REPLACE FUNCTION public.get_custom_profile(
  user_identifier text,
  session_token text
)
RETURNS TABLE (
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
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_user_id text;
  v_is_valid boolean;
  target_profile_id uuid;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid
  INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Locate target profile by multiple identifiers
  SELECT up.id INTO target_profile_id
  FROM public.user_profiles up
  WHERE (up.credential_user_id = user_identifier
         OR up.user_id::text = user_identifier
         OR up.email = user_identifier)
  LIMIT 1;

  IF target_profile_id IS NULL THEN
    RAISE EXCEPTION 'Profile not found for identifier %', user_identifier;
  END IF;

  -- Authorize: session must belong to that profile (by credential_user_id or user_id)
  IF NOT EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.id = target_profile_id
      AND (up.credential_user_id = v_user_id OR up.user_id::text = v_user_id)
  ) THEN
    RAISE EXCEPTION 'Unauthorized to access this profile';
  END IF;

  RETURN QUERY
  SELECT up.id, up.user_id, up.email, up.name, up.phone, up.role, up.location_id,
         up.permissions, up.is_active, up.credential_user_id, up.created_at, up.updated_at
  FROM public.user_profiles up
  WHERE up.id = target_profile_id;
END;
$$;

-- 2) Updater: update_custom_profile
CREATE OR REPLACE FUNCTION public.update_custom_profile(
  user_identifier text,
  session_token text,
  updates jsonb
)
RETURNS TABLE (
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
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_user_id text;           -- session user id (custom credential user id)
  v_is_valid boolean;
  target_rec public.user_profiles%ROWTYPE;
  session_role user_role;
  allowed boolean := false;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid
  INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Find the target profile
  SELECT * INTO target_rec
  FROM public.user_profiles up
  WHERE (up.credential_user_id = user_identifier
         OR up.user_id::text = user_identifier
         OR up.email = user_identifier)
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found for identifier %', user_identifier;
  END IF;

  -- Determine session user's role (from their profile)
  SELECT up.role INTO session_role
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user_id
  ORDER BY up.created_at DESC
  LIMIT 1;

  -- Permissions: owner/manager can edit anyone; a user can edit themselves
  allowed := (session_role = 'owner'::user_role OR session_role = 'manager'::user_role)
             OR (target_rec.credential_user_id = v_user_id OR target_rec.user_id::text = v_user_id);

  IF NOT allowed THEN
    RAISE EXCEPTION 'Unauthorized to update this profile';
  END IF;

  -- Apply updates (only whitelisted fields)
  UPDATE public.user_profiles up
  SET
    name = COALESCE(updates->>'name', up.name),
    email = COALESCE(updates->>'email', up.email),
    phone = COALESCE(updates->>'phone', up.phone),
    role = COALESCE((updates->>'role')::user_role, up.role),
    location_id = COALESCE(NULLIF(updates->>'location_id','')::uuid, up.location_id),
    permissions = COALESCE(updates->'permissions', up.permissions),
    updated_at = now()
  WHERE up.id = target_rec.id
  RETURNING up.id, up.user_id, up.email, up.name, up.phone, up.role, up.location_id,
            up.permissions, up.is_active, up.credential_user_id, up.created_at, up.updated_at
  INTO id, user_id, email, name, phone, role, location_id, permissions, is_active, credential_user_id, created_at, updated_at;

  RETURN;
END;
$$;