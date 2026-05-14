-- Create RPCs to securely write audit logs and manage compliance documents using custom session tokens
-- NOTE: SECURITY DEFINER functions validate session via validate_session_token and map to a profile

-- 1) Create audit log (insert)
CREATE OR REPLACE FUNCTION public.create_audit_log(
  session_token text,
  input_data jsonb
)
RETURNS public.audit_logs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user text;               -- credential user id from session
  v_valid boolean;
  v_profile_user_id uuid;    -- mapped auth user uuid from user_profiles
  rec public.audit_logs%ROWTYPE;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Map to profile's auth user id (uuid)
  SELECT up.user_id INTO v_profile_user_id
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user
  ORDER BY up.created_at DESC
  LIMIT 1;

  INSERT INTO public.audit_logs (user_id, action_type, entity_type, entity_id, description, metadata)
  VALUES (
    v_profile_user_id,
    input_data->>'action_type',
    input_data->>'entity_type',
    NULLIF(input_data->>'entity_id',''),
    input_data->>'description',
    COALESCE(input_data->'metadata', '{}'::jsonb)
  )
  RETURNING * INTO rec;

  RETURN rec;
END;
$$;

-- 2) Create compliance document (insert)
CREATE OR REPLACE FUNCTION public.create_compliance_document(
  session_token text,
  input_data jsonb
)
RETURNS public.compliance_documents
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user text;
  v_valid boolean;
  v_uploader text;
  rec public.compliance_documents%ROWTYPE;
  v_expiry date;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Use credential user id as uploaded_by (or map to profile name if desired)
  v_uploader := v_user;
  v_expiry := (input_data->>'expiry_date')::date;

  INSERT INTO public.compliance_documents (
    type, chemical, vehicle_id, file_name, file_path, file_size, mime_type,
    expiry_date, status, priority, uploaded_by
  ) VALUES (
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
    v_uploader
  )
  RETURNING * INTO rec;

  RETURN rec;
END;
$$;

-- 3) Update compliance document expiry (and recompute status/priority)
CREATE OR REPLACE FUNCTION public.update_compliance_document_expiry(
  session_token text,
  document_id uuid,
  new_expiry_date date
)
RETURNS public.compliance_documents
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user text;
  v_valid boolean;
  rec public.compliance_documents%ROWTYPE;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  UPDATE public.compliance_documents cd
  SET
    expiry_date = new_expiry_date,
    status = public.calculate_document_status(new_expiry_date),
    priority = public.calculate_document_priority(new_expiry_date),
    updated_at = now()
  WHERE cd.id = document_id
  RETURNING * INTO rec;

  IF rec.id IS NULL THEN
    RAISE EXCEPTION 'Document not found';
  END IF;

  RETURN rec;
END;
$$;

-- 4) Delete compliance document
CREATE OR REPLACE FUNCTION public.delete_compliance_document(
  session_token text,
  document_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user text;
  v_valid boolean;
  deleted boolean := false;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  DELETE FROM public.compliance_documents cd
  WHERE cd.id = document_id;
  GET DIAGNOSTICS deleted = ROW_COUNT > 0;

  RETURN deleted;
END;
$$;