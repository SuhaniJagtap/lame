-- Fix get_issues: cast enum/uuid columns to text to match RETURNS TABLE
CREATE OR REPLACE FUNCTION public.get_issues(session_token text)
RETURNS TABLE(
  id uuid,
  vehicle_id text,
  driver_name text,
  issue_type text,
  priority text,
  status text,
  description text,
  reporter_name text,
  assigned_to text,
  resolution_notes text,
  reported_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz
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
  SELECT 
    i.id,
    i.vehicle_id,
    i.driver_name,
    i.issue_type::text,
    i.priority::text,
    i.status::text,
    i.description,
    i.reporter_name,
    (i.assigned_to)::text,
    i.resolution_notes,
    i.reported_at,
    i.resolved_at,
    i.created_at,
    i.updated_at
  FROM public.issues i
  ORDER BY i.reported_at DESC NULLS LAST, i.created_at DESC;
END;
$$;