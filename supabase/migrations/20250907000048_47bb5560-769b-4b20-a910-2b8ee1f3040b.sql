-- Update all compliance documents to have correct status and priority based on their expiry_date
-- This will fix existing documents that may have outdated status values

UPDATE public.compliance_documents 
SET 
  status = public.calculate_document_status(expiry_date),
  priority = public.calculate_document_priority(expiry_date),
  updated_at = now()
WHERE status != public.calculate_document_status(expiry_date) 
   OR priority != public.calculate_document_priority(expiry_date);

-- Create a function to refresh all document statuses (useful for maintenance)
CREATE OR REPLACE FUNCTION public.refresh_all_document_statuses()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  updated_count INTEGER := 0;
BEGIN
  UPDATE public.compliance_documents 
  SET 
    status = public.calculate_document_status(expiry_date),
    priority = public.calculate_document_priority(expiry_date),
    updated_at = now();
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  RETURN updated_count;
END;
$$;

-- Update the get_compliance_documents function to always return calculated status
-- in case the stored status gets out of sync
CREATE OR REPLACE FUNCTION public.get_compliance_documents(session_token text)
RETURNS TABLE(
  id uuid, 
  type text, 
  chemical text, 
  vehicle_id text, 
  file_name text, 
  file_path text, 
  file_size bigint, 
  mime_type text, 
  expiry_date date, 
  status text, 
  priority text, 
  uploaded_by uuid, 
  created_at timestamp with time zone, 
  updated_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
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

  -- Return documents with real-time calculated status and priority
  RETURN QUERY
  SELECT 
    cd.id,
    cd.type,
    cd.chemical,
    cd.vehicle_id,
    cd.file_name,
    cd.file_path,
    cd.file_size,
    cd.mime_type,
    cd.expiry_date,
    public.calculate_document_status(cd.expiry_date) as status,
    public.calculate_document_priority(cd.expiry_date) as priority,
    cd.uploaded_by,
    cd.created_at,
    cd.updated_at
  FROM public.compliance_documents cd
  ORDER BY cd.created_at DESC;
END;
$$;