-- Function to activate a deactivated company
CREATE OR REPLACE FUNCTION public.activate_company(
  session_token text,
  input_company_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user text;
  v_valid boolean;
  v_role user_role;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Check if user is super admin
  SELECT up.role INTO v_role
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user
    AND up.is_active = true
  ORDER BY up.created_at DESC
  LIMIT 1;

  IF v_role != 'super_admin' THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can activate companies';
  END IF;

  -- Update company status to active (only change status, preserve all other data)
  UPDATE public.companies
  SET 
    status = 'active',
    updated_at = now()
  WHERE id = input_company_id
    AND status = 'inactive';

  -- Return true if a row was updated
  IF FOUND THEN
    RETURN true;
  ELSE
    RETURN false;
  END IF;
END;
$$;