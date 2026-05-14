-- Drop and recreate the update_user_credential function with fixed ambiguous column references
DROP FUNCTION IF EXISTS public.update_user_credential(text, text, jsonb);

CREATE OR REPLACE FUNCTION public.update_user_credential(
  session_token text,
  old_user_id text,
  input_data jsonb
)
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
  v_new_user_id text;
  v_new_password text;
  v_credential_record record;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_session_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get session user's role
  SELECT up.role INTO v_user_role
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_session_user_id
    AND up.is_active = true
  ORDER BY up.created_at DESC
  LIMIT 1;

  -- Check authorization (only owner, manager, or super_admin can update credentials)
  IF v_user_role NOT IN ('owner', 'manager', 'super_admin') THEN
    RAISE EXCEPTION 'Unauthorized to update user credentials';
  END IF;

  -- Extract new values
  v_new_user_id := NULLIF(input_data->>'user_id', '');
  v_new_password := NULLIF(input_data->>'password', '');

  -- If user_id is being changed, check it doesn't already exist
  IF v_new_user_id IS NOT NULL AND v_new_user_id != old_user_id THEN
    IF EXISTS (SELECT 1 FROM public.user_credentials WHERE user_credentials.user_id = v_new_user_id) THEN
      RAISE EXCEPTION 'User ID already exists';
    END IF;
  END IF;

  -- First, update user_profiles (before changing the credential_user_id)
  UPDATE public.user_profiles
  SET
    email = COALESCE(NULLIF(input_data->>'email',''), user_profiles.email),
    name = COALESCE(NULLIF(input_data->>'name',''), user_profiles.name),
    phone = COALESCE(input_data->>'phone', user_profiles.phone),
    role = COALESCE((input_data->>'role')::user_role, user_profiles.role),
    is_active = COALESCE((input_data->>'is_active')::boolean, user_profiles.is_active),
    updated_at = now()
  WHERE user_profiles.credential_user_id = old_user_id;

  -- Update user_credentials
  UPDATE public.user_credentials
  SET
    email = COALESCE(NULLIF(input_data->>'email',''), user_credentials.email),
    name = COALESCE(NULLIF(input_data->>'name',''), user_credentials.name),
    phone = COALESCE(input_data->>'phone', user_credentials.phone),
    role = COALESCE((input_data->>'role')::user_role, user_credentials.role),
    is_active = COALESCE((input_data->>'is_active')::boolean, user_credentials.is_active),
    password_hash = CASE 
      WHEN v_new_password IS NOT NULL THEN extensions.crypt(v_new_password, extensions.gen_salt('bf'))
      ELSE user_credentials.password_hash
    END,
    updated_at = now()
  WHERE user_credentials.user_id = old_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User credential not found';
  END IF;

  -- If user_id changed, update it (this must be done separately after other updates)
  IF v_new_user_id IS NOT NULL AND v_new_user_id != old_user_id THEN
    -- Update credential_user_id in user_profiles first
    UPDATE public.user_profiles
    SET
      credential_user_id = v_new_user_id,
      updated_at = now()
    WHERE user_profiles.credential_user_id = old_user_id;

    -- Then update the user_id in user_credentials
    UPDATE public.user_credentials
    SET
      user_id = v_new_user_id,
      updated_at = now()
    WHERE user_credentials.user_id = old_user_id;
  END IF;

  -- Invalidate all sessions for this user (both old and new user_id)
  DELETE FROM public.user_sessions
  WHERE user_sessions.user_id = old_user_id
    OR user_sessions.user_id = COALESCE(v_new_user_id, old_user_id);

  -- Return updated credential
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
  WHERE uc.user_id = COALESCE(v_new_user_id, old_user_id);
END;
$function$;