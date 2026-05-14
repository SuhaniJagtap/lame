-- Create functions for company-specific user management

-- Function to get users by company
CREATE OR REPLACE FUNCTION public.get_users_by_company(input_company_id uuid)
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
  updated_at timestamp with time zone,
  source text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  -- Get users from user_profiles where company_id matches
  RETURN QUERY
  SELECT 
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
    up.updated_at,
    'profile'::text as source
  FROM public.user_profiles up
  WHERE up.company_id = input_company_id
  
  UNION ALL
  
  -- Get users from user_credentials where company_id matches
  SELECT 
    uc.id, 
    NULL::uuid as user_id, 
    uc.email, 
    uc.name, 
    uc.phone, 
    uc.role, 
    uc.location_id, 
    uc.permissions, 
    uc.is_active, 
    uc.user_id as credential_user_id, 
    uc.created_at, 
    uc.updated_at,
    'credential'::text as source
  FROM public.user_credentials uc
  WHERE uc.company_id = input_company_id
  ORDER BY created_at DESC;
END;
$function$;

-- Function to create a company user
CREATE OR REPLACE FUNCTION public.create_company_user(input_company_id uuid, user_data jsonb)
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
  created_at timestamp with time zone, 
  updated_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  new_user_record user_credentials%ROWTYPE;
BEGIN
  -- Insert into user_credentials with company association
  INSERT INTO public.user_credentials (
    user_id,
    email,
    password_hash,
    name,
    phone,
    role,
    location_id,
    permissions,
    company_id,
    is_active
  ) VALUES (
    user_data->>'user_id',
    user_data->>'email',
    user_data->>'password',
    user_data->>'name',
    user_data->>'phone',
    (user_data->>'role')::user_role,
    NULLIF(user_data->>'location_id','')::uuid,
    COALESCE(user_data->'permissions', '{}'::jsonb),
    input_company_id,
    COALESCE((user_data->>'is_active')::boolean, true)
  )
  RETURNING * INTO new_user_record;

  RETURN QUERY
  SELECT 
    new_user_record.id,
    new_user_record.user_id,
    new_user_record.email,
    new_user_record.name,
    new_user_record.phone,
    new_user_record.role,
    new_user_record.location_id,
    new_user_record.permissions,
    new_user_record.is_active,
    new_user_record.created_at,
    new_user_record.updated_at;
END;
$function$;

-- Function to update company user
CREATE OR REPLACE FUNCTION public.update_company_user(input_company_id uuid, user_identifier text, updates jsonb)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  updated_count integer := 0;
BEGIN
  -- Try updating in user_profiles first
  UPDATE public.user_profiles up
  SET
    name = COALESCE(updates->>'name', up.name),
    email = COALESCE(updates->>'email', up.email),
    phone = COALESCE(updates->>'phone', up.phone),
    role = COALESCE((updates->>'role')::user_role, up.role),
    location_id = CASE 
      WHEN updates ? 'location_id' THEN NULLIF(updates->>'location_id','')::uuid
      ELSE up.location_id
    END,
    permissions = COALESCE(updates->'permissions', up.permissions),
    is_active = COALESCE((updates->>'is_active')::boolean, up.is_active),
    updated_at = now()
  WHERE up.company_id = input_company_id 
    AND (up.credential_user_id = user_identifier OR up.user_id::text = user_identifier OR up.email = user_identifier);
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  -- If no rows updated in user_profiles, try user_credentials
  IF updated_count = 0 THEN
    UPDATE public.user_credentials uc
    SET
      name = COALESCE(updates->>'name', uc.name),
      email = COALESCE(updates->>'email', uc.email),
      phone = COALESCE(updates->>'phone', uc.phone),
      role = COALESCE((updates->>'role')::user_role, uc.role),
      location_id = CASE 
        WHEN updates ? 'location_id' THEN NULLIF(updates->>'location_id','')::uuid
        ELSE uc.location_id
      END,
      permissions = COALESCE(updates->'permissions', uc.permissions),
      is_active = COALESCE((updates->>'is_active')::boolean, uc.is_active),
      updated_at = now()
    WHERE uc.company_id = input_company_id 
      AND (uc.user_id = user_identifier OR uc.email = user_identifier);
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
  END IF;

  RETURN updated_count > 0;
END;
$function$;

-- Function to delete/deactivate company user
CREATE OR REPLACE FUNCTION public.deactivate_company_user(input_company_id uuid, user_identifier text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  updated_count integer := 0;
BEGIN
  -- Try deactivating in user_profiles first
  UPDATE public.user_profiles up
  SET
    is_active = false,
    updated_at = now()
  WHERE up.company_id = input_company_id 
    AND (up.credential_user_id = user_identifier OR up.user_id::text = user_identifier OR up.email = user_identifier);
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  -- If no rows updated in user_profiles, try user_credentials
  IF updated_count = 0 THEN
    UPDATE public.user_credentials uc
    SET
      is_active = false,
      updated_at = now()
    WHERE uc.company_id = input_company_id 
      AND (uc.user_id = user_identifier OR uc.email = user_identifier);
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
  END IF;

  RETURN updated_count > 0;
END;
$function$;