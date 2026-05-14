-- Enhanced function to get accurate company analytics for Super Admin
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
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Check if user is super admin
  IF NOT EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.credential_user_id = v_user
      AND up.is_active = true
      AND up.role = 'super_admin'
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can access company analytics';
  END IF;

  -- Return comprehensive company analytics
  RETURN QUERY
  SELECT 
    c.id AS company_id,
    c.name AS company_name,
    -- Calculate total revenue from orders
    COALESCE((
      SELECT SUM(o.total_amount)
      FROM public.orders o
      JOIN public.customers cu ON cu.id = o.customer_id
      WHERE cu.company_id = c.id
    ), 0) AS total_revenue,
    -- Count fleet vehicles
    COALESCE((
      SELECT COUNT(*)
      FROM public.vehicles v
      WHERE v.company_id = c.id
    ), 0)::bigint AS fleet_count,
    -- Count active users
    COALESCE((
      SELECT COUNT(DISTINCT uc.user_id)
      FROM public.user_credentials uc
      WHERE uc.company_id = c.id 
        AND uc.is_active = true
    ), 0)::bigint AS active_users,
    -- Calculate compliance score (percentage of valid documents)
    COALESCE((
      SELECT 
        CASE 
          WHEN COUNT(*) = 0 THEN 100.0
          ELSE (COUNT(*) FILTER (WHERE cd.status = 'valid')::numeric / COUNT(*)::numeric * 100)
        END
      FROM public.compliance_documents cd
      WHERE cd.company_id = c.id
    ), 100.0) AS compliance_score
  FROM public.companies c
  WHERE c.status = 'active'
  ORDER BY c.created_at DESC;
END;
$$;

-- Function to get financial trends for dashboard
CREATE OR REPLACE FUNCTION public.get_financial_trends(session_token text, months_back integer DEFAULT 6)
RETURNS TABLE(
  month text,
  revenue numeric,
  expenses numeric,
  profit numeric,
  period_start date,
  period_end date
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Check if user is super admin
  IF NOT EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.credential_user_id = v_user
      AND up.is_active = true
      AND up.role = 'super_admin'
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can access financial trends';
  END IF;

  -- Return monthly financial data
  RETURN QUERY
  WITH monthly_data AS (
    SELECT 
      DATE_TRUNC('month', generate_series(
        CURRENT_DATE - (months_back || ' months')::interval,
        CURRENT_DATE,
        '1 month'::interval
      )) AS month_start
  )
  SELECT 
    TO_CHAR(md.month_start, 'Mon') AS month,
    -- Revenue from orders
    COALESCE((
      SELECT SUM(o.total_amount)
      FROM public.orders o
      WHERE DATE_TRUNC('month', o.created_at) = md.month_start
    ), 0) AS revenue,
    -- Expenses (driver wages + operating costs from trip analysis)
    COALESCE((
      SELECT SUM(
        COALESCE(dl.driver_wage, 0) + 
        COALESCE(dl.loading_unloading_cost, 0) + 
        COALESCE(dl.toll_charges, 0)
      )
      FROM public.dispatch_logs dl
      WHERE DATE_TRUNC('month', dl.dispatch_time) = md.month_start
    ), 0) AS expenses,
    -- Profit (calculated from trip analysis)
    COALESCE((
      SELECT SUM(ta.gross_profit)
      FROM public.trip_analysis ta
      JOIN public.dispatch_logs dl ON dl.id = ta.dispatch_id
      WHERE DATE_TRUNC('month', dl.dispatch_time) = md.month_start
    ), 0) AS profit,
    md.month_start::date AS period_start,
    (md.month_start + '1 month'::interval - '1 day'::interval)::date AS period_end
  FROM monthly_data md
  ORDER BY md.month_start;
END;
$$;

-- Function to get growth metrics comparison
CREATE OR REPLACE FUNCTION public.get_growth_metrics(session_token text)
RETURNS TABLE(
  metric text,
  current_value numeric,
  previous_value numeric,
  change_percentage numeric
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user text;
  v_valid boolean;
  current_month_start date := DATE_TRUNC('month', CURRENT_DATE)::date;
  previous_month_start date := (DATE_TRUNC('month', CURRENT_DATE) - '1 month'::interval)::date;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Check if user is super admin
  IF NOT EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.credential_user_id = v_user
      AND up.is_active = true
      AND up.role = 'super_admin'
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can access growth metrics';
  END IF;

  RETURN QUERY
  -- Revenue growth
  SELECT 
    'Revenue'::text,
    COALESCE((SELECT SUM(o.total_amount) FROM public.orders o WHERE o.created_at >= current_month_start), 0),
    COALESCE((SELECT SUM(o.total_amount) FROM public.orders o WHERE o.created_at >= previous_month_start AND o.created_at < current_month_start), 0),
    CASE 
      WHEN COALESCE((SELECT SUM(o.total_amount) FROM public.orders o WHERE o.created_at >= previous_month_start AND o.created_at < current_month_start), 0) = 0 THEN 0
      ELSE ((COALESCE((SELECT SUM(o.total_amount) FROM public.orders o WHERE o.created_at >= current_month_start), 0) - 
             COALESCE((SELECT SUM(o.total_amount) FROM public.orders o WHERE o.created_at >= previous_month_start AND o.created_at < current_month_start), 0)) / 
             COALESCE((SELECT SUM(o.total_amount) FROM public.orders o WHERE o.created_at >= previous_month_start AND o.created_at < current_month_start), 1) * 100)
    END
  UNION ALL
  -- Companies growth
  SELECT 
    'Companies'::text,
    (SELECT COUNT(*)::numeric FROM public.companies WHERE created_at >= current_month_start),
    (SELECT COUNT(*)::numeric FROM public.companies WHERE created_at >= previous_month_start AND created_at < current_month_start),
    CASE 
      WHEN (SELECT COUNT(*) FROM public.companies WHERE created_at >= previous_month_start AND created_at < current_month_start) = 0 THEN 0
      ELSE (((SELECT COUNT(*) FROM public.companies WHERE created_at >= current_month_start)::numeric - 
             (SELECT COUNT(*) FROM public.companies WHERE created_at >= previous_month_start AND created_at < current_month_start)::numeric) / 
             GREATEST((SELECT COUNT(*) FROM public.companies WHERE created_at >= previous_month_start AND created_at < current_month_start), 1)::numeric * 100)
    END
  UNION ALL
  -- Users growth
  SELECT 
    'Users'::text,
    (SELECT COUNT(*)::numeric FROM public.user_credentials WHERE created_at >= current_month_start AND is_active = true),
    (SELECT COUNT(*)::numeric FROM public.user_credentials WHERE created_at >= previous_month_start AND created_at < current_month_start AND is_active = true),
    CASE 
      WHEN (SELECT COUNT(*) FROM public.user_credentials WHERE created_at >= previous_month_start AND created_at < current_month_start AND is_active = true) = 0 THEN 0
      ELSE (((SELECT COUNT(*) FROM public.user_credentials WHERE created_at >= current_month_start AND is_active = true)::numeric - 
             (SELECT COUNT(*) FROM public.user_credentials WHERE created_at >= previous_month_start AND created_at < current_month_start AND is_active = true)::numeric) / 
             GREATEST((SELECT COUNT(*) FROM public.user_credentials WHERE created_at >= previous_month_start AND created_at < current_month_start AND is_active = true), 1)::numeric * 100)
    END
  UNION ALL
  -- Fleet growth
  SELECT 
    'Fleet'::text,
    (SELECT COUNT(*)::numeric FROM public.vehicles WHERE created_at >= current_month_start),
    (SELECT COUNT(*)::numeric FROM public.vehicles WHERE created_at >= previous_month_start AND created_at < current_month_start),
    CASE 
      WHEN (SELECT COUNT(*) FROM public.vehicles WHERE created_at >= previous_month_start AND created_at < current_month_start) = 0 THEN 0
      ELSE (((SELECT COUNT(*) FROM public.vehicles WHERE created_at >= current_month_start)::numeric - 
             (SELECT COUNT(*) FROM public.vehicles WHERE created_at >= previous_month_start AND created_at < current_month_start)::numeric) / 
             GREATEST((SELECT COUNT(*) FROM public.vehicles WHERE created_at >= previous_month_start AND created_at < current_month_start), 1)::numeric * 100)
    END;
END;
$$;