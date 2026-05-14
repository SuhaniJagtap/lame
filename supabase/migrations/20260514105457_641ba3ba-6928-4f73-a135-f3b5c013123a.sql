CREATE OR REPLACE FUNCTION public.create_issue(session_token text, input_data jsonb)
 RETURNS issues
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user text;
  v_valid boolean;
  v_profile_user_id uuid;
  v_company_id uuid;
  rec public.issues%ROWTYPE;
BEGIN
  SELECT t.user_id, t.is_valid
  INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  SELECT up.user_id, up.company_id
  INTO v_profile_user_id, v_company_id
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user
    AND up.is_active = true
    AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role, 'fleet_manager'::user_role])
  ORDER BY up.created_at DESC
  LIMIT 1;

  IF v_profile_user_id IS NULL THEN
    RAISE EXCEPTION 'User not found or unauthorized to create issues';
  END IF;

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'User has no associated company';
  END IF;

  INSERT INTO public.issues (
    vehicle_id, driver_name, issue_type, priority, description,
    reporter_name, status, assigned_to, resolution_notes, reported_at, company_id
  ) VALUES (
    input_data->>'vehicle_id',
    input_data->>'driver_name',
    (input_data->>'issue_type')::issue_type,
    (input_data->>'priority')::issue_priority,
    input_data->>'description',
    input_data->>'reporter_name',
    COALESCE((input_data->>'status')::issue_status, 'open'::issue_status),
    NULLIF(input_data->>'assigned_to',''),
    NULLIF(input_data->>'resolution_notes',''),
    COALESCE((input_data->>'reported_at')::timestamptz, now()),
    v_company_id
  )
  RETURNING * INTO rec;

  RETURN rec;
END;
$function$;