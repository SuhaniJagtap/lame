CREATE OR REPLACE FUNCTION public.create_compliance_document(session_token text, input_data jsonb)
 RETURNS compliance_documents
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user text;
  v_valid boolean;
  v_company_id uuid;
  v_expiry date;
  rec public.compliance_documents%ROWTYPE;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT COALESCE(v_valid, false) THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  SELECT up.company_id INTO v_company_id
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user
    AND up.is_active = true
  LIMIT 1;

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'User has no associated company';
  END IF;

  v_expiry := (input_data->>'expiry_date')::date;

  INSERT INTO public.compliance_documents (
    company_id, type, chemical, vehicle_id, file_name, file_path, file_size, mime_type,
    expiry_date, status, priority, uploaded_by
  ) VALUES (
    v_company_id,
    input_data->>'type',
    input_data->>'chemical',
    input_data->>'vehicle_id',
    input_data->>'file_name',
    input_data->>'file_path',
    NULLIF(input_data->>'file_size','')::integer,
    input_data->>'mime_type',
    v_expiry,
    public.calculate_document_status(v_expiry),
    public.calculate_document_priority(v_expiry),
    v_user
  )
  RETURNING * INTO rec;

  RETURN rec;
END;
$function$;