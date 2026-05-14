-- Drop and recreate get_user_company_info with correct signature
DROP FUNCTION IF EXISTS public.get_user_company_info(text);

CREATE OR REPLACE FUNCTION public.get_user_company_info(session_token text)
RETURNS TABLE(
  company_id uuid,
  company_name text,
  company_email text,
  company_status text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id text;
  v_is_valid boolean;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get company info from user_credentials
  RETURN QUERY
  SELECT 
    c.id as company_id,
    c.name as company_name,
    c.email as company_email,
    c.status as company_status
  FROM public.user_credentials uc
  JOIN public.companies c ON c.id = uc.company_id
  WHERE uc.user_id = v_user_id
    AND uc.is_active = true
  LIMIT 1;
END;
$function$;

-- Fix create_user_credential to accept and use company_id
CREATE OR REPLACE FUNCTION public.create_user_credential(session_token text, input_data jsonb)
RETURNS SETOF user_credentials
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_session_user_id text;
  v_is_valid boolean;
  v_creator_uuid uuid;
  v_creator_company_id uuid;
  rec public.user_credentials%ROWTYPE;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid
  INTO v_session_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Try to map session credential user to a profile/user UUID and get their company
  SELECT up.user_id, uc.company_id
  INTO v_creator_uuid, v_creator_company_id
  FROM public.user_profiles up
  LEFT JOIN public.user_credentials uc ON uc.user_id = up.credential_user_id
  WHERE up.credential_user_id = v_session_user_id
  ORDER BY up.created_at DESC
  LIMIT 1;

  -- Ensure the mapped UUID exists
  IF v_creator_uuid IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.users u WHERE u.id = v_creator_uuid) THEN
      IF NOT EXISTS (SELECT 1 FROM public.user_profiles up2 WHERE up2.user_id = v_creator_uuid) THEN
        v_creator_uuid := NULL;
      END IF;
    END IF;
  END IF;

  -- Insert credentials with company_id from input or inherited from creator
  INSERT INTO public.user_credentials (
    user_id,
    email,
    password_hash,
    name,
    phone,
    role,
    location_id,
    permissions,
    is_active,
    created_by,
    company_id
  ) VALUES (
    input_data->>'user_id',
    input_data->>'email',
    input_data->>'password',
    input_data->>'name',
    NULLIF(input_data->>'phone',''),
    (input_data->>'role')::user_role,
    NULLIF(input_data->>'location_id','')::uuid,
    COALESCE(input_data->'permissions', '{}'::jsonb),
    true,
    v_creator_uuid,
    COALESCE(NULLIF(input_data->>'company_id','')::uuid, v_creator_company_id)
  )
  RETURNING * INTO rec;

  -- Create corresponding user_profile with same company association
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
  ) VALUES (
    rec.email,
    rec.name,
    rec.phone,
    rec.role,
    rec.location_id,
    rec.permissions,
    rec.is_active,
    rec.user_id,
    rec.company_id,
    v_creator_uuid
  )
  ON CONFLICT (credential_user_id) DO NOTHING;

  RETURN QUERY SELECT rec.*;
END;
$function$;