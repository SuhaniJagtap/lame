-- Create function to get users with their company information
CREATE OR REPLACE FUNCTION public.get_users_with_companies(session_token text)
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
  source text,
  company_id uuid,
  company_name text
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
  SELECT t.user_id, t.is_valid
  INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Authorization: only super_admin can see all users
  IF NOT EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.credential_user_id = v_user_id
      AND up.is_active = true
      AND up.role = 'super_admin'::user_role
  ) THEN
    RAISE EXCEPTION 'Unauthorized to view all users';
  END IF;

  -- Return users from user_profiles with company information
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
    'profile'::text as source,
    uc.company_id,
    c.name as company_name
  FROM public.user_profiles up
  LEFT JOIN public.user_credentials uc ON up.credential_user_id = uc.user_id
  LEFT JOIN public.companies c ON uc.company_id = c.id
  WHERE up.role != 'super_admin'::user_role
  ORDER BY up.created_at DESC;
END;
$function$;