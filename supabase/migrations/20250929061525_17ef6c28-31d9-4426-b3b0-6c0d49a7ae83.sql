-- Function to get company analytics for Super Admin
CREATE OR REPLACE FUNCTION public.get_company_analytics(session_token text)
RETURNS TABLE(
  company_id uuid,
  company_name text,
  total_revenue numeric,
  fleet_count bigint,
  active_users bigint,
  compliance_score numeric
)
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
  ORDER BY up.created_at DESC
  LIMIT 1;

  IF v_role != 'super_admin' THEN
    RAISE EXCEPTION 'Unauthorized: Super admin access required';
  END IF;

  RETURN QUERY
  SELECT 
    c.id as company_id,
    c.name as company_name,
    COALESCE(SUM(t.total_amount), 0) as total_revenue,
    COUNT(DISTINCT v.id) as fleet_count,
    COUNT(DISTINCT up.id) as active_users,
    -- Simple compliance score based on document count
    CASE 
      WHEN COUNT(cd.id) > 0 THEN 85.0 
      ELSE 0.0 
    END as compliance_score
  FROM companies c
  LEFT JOIN user_profiles up ON up.location_id IN (
    SELECT l.id FROM locations l WHERE l.name ILIKE '%' || LOWER(c.name) || '%'
  ) AND up.is_active = true
  LEFT JOIN vehicles v ON true -- Simplified join for demo
  LEFT JOIN transactions t ON t.location_id IN (
    SELECT l.id FROM locations l WHERE l.name ILIKE '%' || LOWER(c.name) || '%'
  )
  LEFT JOIN compliance_documents cd ON cd.vehicle_id IN (
    SELECT v2.vehicle_id FROM vehicles v2 LIMIT 5
  )
  WHERE c.status = 'active'
  GROUP BY c.id, c.name
  ORDER BY c.created_at DESC;
END;
$$;