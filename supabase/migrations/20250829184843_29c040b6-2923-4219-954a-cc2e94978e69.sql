-- Create a secure RPC to create user credentials using custom session tokens
CREATE OR REPLACE FUNCTION public.create_user_credential(
  session_token text,
  input_data jsonb
)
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
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_session_user text;
  v_is_valid boolean;
  v_creator uuid;
  v_role user_role;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid
  INTO v_session_user, v_is_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Resolve the creator's profile (uuid) from credential user id
  SELECT up.user_id INTO v_creator
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_session_user
  ORDER BY up.created_at DESC
  LIMIT 1;

  IF v_creator IS NULL THEN
    RAISE EXCEPTION 'Creator profile not found for session user %', v_session_user;
  END IF;

  -- Authorization: only owners and managers can manage credentials
  IF NOT EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.user_id = v_creator
      AND up.is_active = true
      AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role])
  ) THEN
    RAISE EXCEPTION 'Unauthorized to create user credentials';
  END IF;

  -- Parse role from input (defaults to technician)
  BEGIN
    v_role := COALESCE((input_data->>'role')::user_role, 'technician'::user_role);
  EXCEPTION WHEN others THEN
    RAISE EXCEPTION 'Invalid role value: %', input_data->>'role';
  END;

  INSERT INTO public.user_credentials (
    user_id, email, password_hash, name, phone, role, location_id, permissions, created_by
  ) VALUES (
    input_data->>'user_id',
    input_data->>'email',
    input_data->>'password', -- hashed by trigger
    input_data->>'name',
    NULLIF(input_data->>'phone',''),
    v_role,
    NULLIF(input_data->>'location_id','')::uuid,
    COALESCE(input_data->'permissions', '{}'::jsonb),
    v_creator
  )
  RETURNING
    user_credentials.id,
    user_credentials.user_id,
    user_credentials.email,
    user_credentials.name,
    user_credentials.phone,
    user_credentials.role,
    user_credentials.location_id,
    user_credentials.permissions,
    user_credentials.is_active,
    user_credentials.created_by,
    user_credentials.created_at,
    user_credentials.updated_at
  INTO id, user_id, email, name, phone, role, location_id, permissions, is_active, created_by, created_at, updated_at;

  RETURN;
END;
$$;