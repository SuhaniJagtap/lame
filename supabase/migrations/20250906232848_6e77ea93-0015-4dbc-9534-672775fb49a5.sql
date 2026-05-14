-- Create function to update dispatch status with proper authentication
CREATE OR REPLACE FUNCTION public.update_dispatch_status(session_token text, dispatch_id uuid, new_status text)
RETURNS dispatch_logs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user text;
  v_valid boolean;
  rec public.dispatch_logs%ROWTYPE;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Authorization: owners/managers/technicians can update dispatch status
  IF NOT EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.credential_user_id = v_user
      AND up.is_active = true
      AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  ) THEN
    RAISE EXCEPTION 'Unauthorized to update dispatch status';
  END IF;

  -- Update the dispatch status
  UPDATE public.dispatch_logs
  SET status = new_status, updated_at = now()
  WHERE id = dispatch_id
  RETURNING * INTO rec;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Dispatch not found';
  END IF;

  RETURN rec;
END;
$$;