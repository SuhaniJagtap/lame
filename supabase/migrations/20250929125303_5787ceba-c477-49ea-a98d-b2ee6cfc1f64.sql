-- Drop the existing function first and recreate with the new signature
DROP FUNCTION IF EXISTS public.get_custom_profile(text, text);

-- Recreate the function with company_id included
CREATE OR REPLACE FUNCTION public.get_custom_profile(user_identifier text, session_token text)
RETURNS TABLE(id uuid, user_id uuid, email text, name text, phone text, role user_role, location_id uuid, permissions jsonb, is_active boolean, credential_user_id text, company_id uuid, created_at timestamp with time zone, updated_at timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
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
    -- Authorize: session must belong to that profile
    IF NOT EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = target_profile_id
        AND (up.credential_user_id = v_user_id OR up.user_id::text = v_user_id)
    ) THEN
      RAISE EXCEPTION 'Unauthorized to access this profile';
    END IF;

    RETURN QUERY
    SELECT up.id, up.user_id, up.email, up.name, up.phone, up.role, up.location_id,
           up.permissions, up.is_active, up.credential_user_id, up.company_id, up.created_at, up.updated_at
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

  -- Authorize: session must belong to this credential user
  IF v_user_id != user_identifier THEN
    -- Also check by email
    IF NOT EXISTS (
      SELECT 1 FROM public.user_credentials uc
      WHERE uc.email = user_identifier AND uc.user_id = v_user_id
    ) THEN
      RAISE EXCEPTION 'Unauthorized to access this profile';
    END IF;
  END IF;

  RETURN QUERY
  SELECT uc.id, NULL::uuid as user_id, uc.email, uc.name, uc.phone, uc.role, uc.location_id,
         uc.permissions, uc.is_active, uc.user_id as credential_user_id, uc.company_id, uc.created_at, uc.updated_at
  FROM public.user_credentials uc
  WHERE (uc.user_id = user_identifier OR uc.email = user_identifier);
END;
$function$;

-- Create a function to get company info for a user
CREATE OR REPLACE FUNCTION public.get_user_company_info(session_token text)
RETURNS TABLE(company_id uuid, company_name text, company_email text, company_status text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_user_id text;
  v_is_valid boolean;
  user_company_id uuid;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid
  INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get company_id from user_credentials first (since these are company-specific)
  SELECT uc.company_id INTO user_company_id
  FROM public.user_credentials uc
  WHERE uc.user_id = v_user_id AND uc.is_active = true
  LIMIT 1;

  -- If not found in credentials, try user_profiles
  IF user_company_id IS NULL THEN
    SELECT up.company_id INTO user_company_id
    FROM public.user_profiles up
    WHERE up.credential_user_id = v_user_id AND up.is_active = true
    LIMIT 1;
  END IF;

  -- Return company information if found
  IF user_company_id IS NOT NULL THEN
    RETURN QUERY
    SELECT c.id, c.name, c.email, c.status
    FROM public.companies c
    WHERE c.id = user_company_id;
  END IF;
END;
$function$;