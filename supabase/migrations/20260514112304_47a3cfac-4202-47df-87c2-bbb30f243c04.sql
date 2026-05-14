CREATE OR REPLACE FUNCTION public.create_compliance_document(session_token text, input_data jsonb)
RETURNS public.compliance_documents
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_ctx record;
  v_expiry date;
  rec public.compliance_documents%ROWTYPE;
BEGIN
  SELECT * INTO v_ctx
  FROM public.get_session_context(session_token)
  LIMIT 1;

  IF NOT COALESCE(v_ctx.is_valid, false) THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  IF v_ctx.company_id IS NULL THEN
    RAISE EXCEPTION 'User has no associated company';
  END IF;

  UPDATE public.user_sessions
     SET expires_at = now() + interval '7 days',
         last_accessed = now()
   WHERE session_token = create_compliance_document.session_token;

  v_expiry := (input_data->>'expiry_date')::date;

  INSERT INTO public.compliance_documents (
    company_id,
    type,
    chemical,
    vehicle_id,
    file_name,
    file_path,
    file_size,
    mime_type,
    expiry_date,
    status,
    priority,
    uploaded_by
  ) VALUES (
    v_ctx.company_id,
    input_data->>'type',
    input_data->>'chemical',
    input_data->>'vehicle_id',
    input_data->>'file_name',
    input_data->>'file_path',
    NULLIF(input_data->>'file_size', '')::integer,
    input_data->>'mime_type',
    v_expiry,
    public.calculate_document_status(v_expiry),
    public.calculate_document_priority(v_expiry),
    v_ctx.user_uuid
  )
  RETURNING * INTO rec;

  RETURN rec;
END;
$function$;