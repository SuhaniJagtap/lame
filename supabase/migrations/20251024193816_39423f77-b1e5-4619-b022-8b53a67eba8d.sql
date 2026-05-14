-- Add unique constraint on credential_user_id if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'user_profiles_credential_user_id_key'
  ) THEN
    ALTER TABLE public.user_profiles 
    ADD CONSTRAINT user_profiles_credential_user_id_key UNIQUE (credential_user_id);
  END IF;
END $$;

-- Create missing user profiles for users that only have credentials
INSERT INTO public.user_profiles (
  email,
  name,
  phone,
  role,
  location_id,
  permissions,
  is_active,
  credential_user_id,
  company_id,
  created_by
)
SELECT 
  uc.email,
  uc.name,
  uc.phone,
  uc.role,
  uc.location_id,
  uc.permissions,
  uc.is_active,
  uc.user_id,
  uc.company_id,
  uc.created_by
FROM public.user_credentials uc
WHERE NOT EXISTS (
  SELECT 1 FROM public.user_profiles up
  WHERE up.credential_user_id = uc.user_id
)
ON CONFLICT (credential_user_id) DO NOTHING;

-- Drop and recreate update_user_profile RPC
DROP FUNCTION IF EXISTS public.update_user_profile(text, jsonb);

CREATE OR REPLACE FUNCTION public.update_user_profile(session_token text, input_data jsonb)
RETURNS SETOF user_profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id text;
  v_is_valid boolean;
  v_user_role user_role;
  v_profile_id uuid;
  rec public.user_profiles%ROWTYPE;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get session user's role
  SELECT up.role INTO v_user_role
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user_id
    AND up.is_active = true
  ORDER BY up.created_at DESC
  LIMIT 1;

  -- Check authorization (owner, manager, or editing own profile)
  v_profile_id := (input_data->>'id')::uuid;
  
  IF v_user_role NOT IN ('owner', 'manager', 'super_admin') THEN
    -- Check if editing own profile
    IF NOT EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = v_profile_id
        AND up.credential_user_id = v_user_id
    ) THEN
      RAISE EXCEPTION 'Unauthorized to update this user profile';
    END IF;
  END IF;

  -- Update the user profile
  UPDATE public.user_profiles up
  SET
    name = COALESCE(input_data->>'name', up.name),
    email = COALESCE(NULLIF(input_data->>'email',''), up.email),
    phone = COALESCE(input_data->>'phone', up.phone),
    role = COALESCE((input_data->>'role')::user_role, up.role),
    is_active = COALESCE((input_data->>'is_active')::boolean, up.is_active),
    updated_at = now()
  WHERE up.id = v_profile_id
  RETURNING up.* INTO rec;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;

  -- Also update corresponding user_credentials if they exist
  UPDATE public.user_credentials uc
  SET
    name = rec.name,
    phone = rec.phone,
    role = rec.role,
    is_active = rec.is_active,
    updated_at = now()
  WHERE uc.user_id = rec.credential_user_id;

  RETURN QUERY SELECT rec.*;
END;
$function$;