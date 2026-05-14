-- Drop existing function first
DROP FUNCTION IF EXISTS public.update_user_credential(text, text, jsonb);

-- Create function to update user credentials (user_id and password)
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
    IF EXISTS (SELECT 1 FROM public.user_credentials WHERE user_id = v_new_user_id) THEN
      RAISE EXCEPTION 'User ID already exists';
    END IF;
  END IF;

  -- Update user_credentials
  UPDATE public.user_credentials uc
  SET
    user_id = COALESCE(v_new_user_id, uc.user_id),
    email = COALESCE(NULLIF(input_data->>'email',''), uc.email),
    name = COALESCE(NULLIF(input_data->>'name',''), uc.name),
    phone = COALESCE(input_data->>'phone', uc.phone),
    role = COALESCE((input_data->>'role')::user_role, uc.role),
    is_active = COALESCE((input_data->>'is_active')::boolean, uc.is_active),
    password_hash = CASE 
      WHEN v_new_password IS NOT NULL THEN extensions.crypt(v_new_password, extensions.gen_salt('bf'))
      ELSE uc.password_hash
    END,
    updated_at = now()
  WHERE uc.user_id = old_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User credential not found';
  END IF;

  -- Update corresponding user_profiles
  UPDATE public.user_profiles up
  SET
    credential_user_id = COALESCE(v_new_user_id, up.credential_user_id),
    email = COALESCE(NULLIF(input_data->>'email',''), up.email),
    name = COALESCE(NULLIF(input_data->>'name',''), up.name),
    phone = COALESCE(input_data->>'phone', up.phone),
    role = COALESCE((input_data->>'role')::user_role, up.role),
    is_active = COALESCE((input_data->>'is_active')::boolean, up.is_active),
    updated_at = now()
  WHERE up.credential_user_id = old_user_id;

  -- Invalidate all sessions for this user (both old and new user_id)
  DELETE FROM public.user_sessions
  WHERE user_id = old_user_id
    OR user_id = COALESCE(v_new_user_id, old_user_id);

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