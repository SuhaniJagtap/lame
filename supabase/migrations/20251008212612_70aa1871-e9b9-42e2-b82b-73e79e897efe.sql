-- Create function to get trip analysis data with session token authentication
CREATE OR REPLACE FUNCTION public.get_trip_analysis_data(session_token text)
RETURNS TABLE(
  id uuid,
  dispatch_id uuid,
  selling_price numeric,
  distance_km numeric,
  duration_hours numeric,
  total_revenue numeric,
  total_cost numeric,
  gross_profit numeric,
  profit_margin numeric,
  cost_per_km numeric,
  revenue_per_km numeric,
  is_profitable boolean,
  analysis_status text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user_id text;
  v_is_valid boolean;
  v_user_role user_role;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get user role from user_profiles
  SELECT up.role INTO v_user_role
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user_id
    AND up.is_active = true
  ORDER BY up.created_at DESC
  LIMIT 1;

  -- Super admins, owners, managers, and technicians can view trip analysis
  IF v_user_role NOT IN ('super_admin', 'owner', 'manager', 'technician') THEN
    RAISE EXCEPTION 'Unauthorized to view trip analysis data';
  END IF;

  -- Return all trip analysis data
  RETURN QUERY
  SELECT 
    ta.id,
    ta.dispatch_id,
    ta.selling_price,
    ta.distance_km,
    ta.duration_hours,
    ta.total_revenue,
    ta.total_cost,
    ta.gross_profit,
    ta.profit_margin,
    ta.cost_per_km,
    ta.revenue_per_km,
    ta.is_profitable,
    ta.analysis_status,
    ta.created_at,
    ta.updated_at
  FROM public.trip_analysis ta
  ORDER BY ta.created_at DESC;
END;
$$;

-- Add comment
COMMENT ON FUNCTION public.get_trip_analysis_data(text) IS 'Fetches trip analysis data with session token authentication for authorized users';