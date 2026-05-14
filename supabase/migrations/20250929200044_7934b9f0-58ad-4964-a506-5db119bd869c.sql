-- Update get_users_with_companies function to properly handle user-company relationships
-- First, let's see the current structure and create a better function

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

  -- Authorization: only super admins can view all users
  IF NOT EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.credential_user_id = v_user_id
      AND up.is_active = true
      AND up.role = 'super_admin'::user_role
  ) THEN
    RAISE EXCEPTION 'Unauthorized to view all users';
  END IF;

  -- Return users with company information from multiple sources
  RETURN QUERY
  WITH user_company_mapping AS (
    -- Get company info from user_credentials table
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
      COALESCE(uc.company_id, up.company_id) as company_id,
      c.name as company_name
    FROM public.user_profiles up
    LEFT JOIN public.user_credentials uc ON uc.user_id = up.credential_user_id
    LEFT JOIN public.companies c ON c.id = COALESCE(uc.company_id, up.company_id)
    WHERE up.is_active = true
    
    UNION ALL
    
    -- Get users from credentials table that might not have profiles yet
    SELECT 
      gen_random_uuid() as id,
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
      'credential'::text as source,
      uc.company_id,
      c.name as company_name
    FROM public.user_credentials uc
    LEFT JOIN public.companies c ON c.id = uc.company_id
    LEFT JOIN public.user_profiles up ON up.credential_user_id = uc.user_id
    WHERE uc.is_active = true AND up.id IS NULL
  )
  SELECT 
    ucm.id,
    ucm.user_id,
    ucm.email,
    ucm.name,
    ucm.phone,
    ucm.role,
    ucm.location_id,
    ucm.permissions,
    ucm.is_active,
    ucm.credential_user_id,
    ucm.created_at,
    ucm.updated_at,
    ucm.source,
    ucm.company_id,
    ucm.company_name
  FROM user_company_mapping ucm
  ORDER BY ucm.created_at DESC;
END;
$function$;

-- Also add company_id to user_profiles table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_profiles' 
                   AND column_name = 'company_id') THEN
        ALTER TABLE public.user_profiles ADD COLUMN company_id uuid REFERENCES public.companies(id);
    END IF;
END $$;