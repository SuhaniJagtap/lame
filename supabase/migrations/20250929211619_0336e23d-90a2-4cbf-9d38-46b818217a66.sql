-- Create function to assign existing user to a company
CREATE OR REPLACE FUNCTION public.assign_user_to_company(
  session_token text,
  user_identifier text,
  target_company_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id text;
  v_is_valid boolean;
  v_session_role user_role;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get session user's role (must be super_admin)
  SELECT up.role INTO v_session_role
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user_id
    AND up.is_active = true
  LIMIT 1;

  -- Only super admins can assign users to companies
  IF v_session_role != 'super_admin'::user_role THEN
    RAISE EXCEPTION 'Only super admins can assign users to companies';
  END IF;

  -- Update user_credentials to assign them to the company
  UPDATE public.user_credentials
  SET 
    company_id = target_company_id,
    updated_at = now()
  WHERE user_id = user_identifier
    AND is_active = true;

  IF NOT FOUND THEN
    -- Try updating by email if user_id didn't match
    UPDATE public.user_credentials
    SET 
      company_id = target_company_id,
      updated_at = now()
    WHERE email = user_identifier
      AND is_active = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'User not found';
    END IF;
  END IF;

  -- Also update user_profiles if exists
  UPDATE public.user_profiles
  SET 
    company_id = target_company_id,
    updated_at = now()
  WHERE credential_user_id = user_identifier
    AND is_active = true;

  RETURN true;
END;
$function$;