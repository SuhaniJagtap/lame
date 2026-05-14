DROP FUNCTION IF EXISTS public.get_custom_profile(text, text);

CREATE OR REPLACE FUNCTION public.get_custom_profile(user_identifier text, session_token text)
RETURNS TABLE(
  id uuid, user_id uuid, email text, name text, phone text, role text, location_id text,
  permissions json, is_active boolean, credential_user_id text, company_id text, created_at timestamptz, updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

  -- First try to find in user_profiles
  SELECT up.id INTO target_profile_id
  FROM public.user_profiles up
  WHERE (up.credential_user_id = user_identifier
         OR up.user_id::text = user_identifier
         OR up.email = user_identifier)
  LIMIT 1;

  IF target_profile_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = target_profile_id
        AND (up.credential_user_id = v_user_id OR up.user_id::text = v_user_id)
    ) THEN
      RAISE EXCEPTION 'Unauthorized to access this profile';
    END IF;

    RETURN QUERY
    SELECT up.id, up.user_id, up.email, up.name, up.phone, up.role::text, NULL::text as location_id,
           up.permissions::json, up.is_active, up.credential_user_id, up.company_id::text, up.created_at, up.updated_at
    FROM public.user_profiles up
    WHERE up.id = target_profile_id;
    RETURN;
  END IF;

  -- If not found in user_profiles, try user_credentials
  IF NOT EXISTS (
    SELECT 1 FROM public.user_credentials uc
    WHERE uc.user_id = user_identifier OR uc.email = user_identifier
  ) THEN
    RAISE EXCEPTION 'Profile not found for identifier %', user_identifier;
  END IF;

  IF v_user_id != user_identifier THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.user_credentials uc
      WHERE uc.email = user_identifier AND uc.user_id = v_user_id
    ) THEN
      RAISE EXCEPTION 'Unauthorized to access this profile';
    END IF;
  END IF;

  RETURN QUERY
  SELECT uc.id, NULL::uuid as user_id, uc.email, uc.name, uc.phone, uc.role::text, NULL::text as location_id,
         uc.permissions::json, uc.is_active, uc.user_id as credential_user_id, uc.company_id::text, uc.created_at, uc.updated_at
  FROM public.user_credentials uc
  WHERE (uc.user_id = user_identifier OR uc.email = user_identifier);
END;
$$;