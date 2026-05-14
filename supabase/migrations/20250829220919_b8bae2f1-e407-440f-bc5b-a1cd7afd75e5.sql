-- Drop and recreate the get_compliance_documents function with correct column types
DROP FUNCTION IF EXISTS public.get_compliance_documents(text);

CREATE OR REPLACE FUNCTION public.get_compliance_documents(session_token text)
RETURNS TABLE(
  id uuid, 
  type text, 
  chemical text, 
  vehicle_id text, 
  file_name text, 
  file_path text, 
  file_size integer, 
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
SET search_path TO 'public'
AS $$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  RETURN QUERY
  SELECT cd.id, cd.type, cd.chemical, cd.vehicle_id, cd.file_name, cd.file_path,
         cd.file_size, cd.mime_type, cd.expiry_date, cd.status, cd.priority,
         cd.uploaded_by, cd.created_at, cd.updated_at
  FROM public.compliance_documents cd
  ORDER BY cd.created_at DESC;
END;
$$;