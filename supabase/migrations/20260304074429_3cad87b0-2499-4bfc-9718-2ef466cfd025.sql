-- Centralized super admin resolver that supports both credential-based profiles and global system_admins
CREATE OR REPLACE FUNCTION public.is_super_admin_user_identifier(p_user_identifier text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH normalized AS (
    SELECT lower(btrim(COALESCE(p_user_identifier, ''))) AS user_identifier
  )
  SELECT (
    EXISTS (
      SELECT 1
      FROM public.user_profiles up
      CROSS JOIN normalized n
      WHERE lower(btrim(COALESCE(up.credential_user_id, ''))) = n.user_identifier
        AND up.is_active = true
        AND up.role = 'super_admin'
    )
    OR EXISTS (
      SELECT 1
      FROM public.system_admins sa
      CROSS JOIN normalized n
      WHERE sa.is_active = true
        AND sa.deleted_at IS NULL
        AND (
          lower(btrim(sa.email)) = n.user_identifier
          OR lower(split_part(sa.email, '@', 1)) = n.user_identifier
        )
    )
  );
$$;

-- Fix super-admin authorization for company activation
CREATE OR REPLACE FUNCTION public.activate_company(session_token text, input_company_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  IF NOT public.is_super_admin_user_identifier(v_user) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can activate companies';
  END IF;

  UPDATE public.companies
  SET status = 'active',
      updated_at = now()
  WHERE id = input_company_id
    AND status = 'inactive';

  RETURN FOUND;
END;
$function$;

-- Fix super-admin authorization for company analytics
CREATE OR REPLACE FUNCTION public.get_company_analytics(session_token text)
RETURNS TABLE(company_id uuid, company_name text, total_revenue numeric, fleet_count bigint, active_users bigint, compliance_score numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  IF NOT public.is_super_admin_user_identifier(v_user) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can access company analytics';
  END IF;

  RETURN QUERY
  SELECT
    c.id AS company_id,
    c.name AS company_name,
    COALESCE((
      SELECT SUM(o.total_amount)
      FROM public.orders o
      JOIN public.customers cu ON cu.id = o.customer_id
      WHERE cu.company_id = c.id
    ), 0) AS total_revenue,
    COALESCE((
      SELECT COUNT(*)
      FROM public.vehicles v
      WHERE v.company_id = c.id
    ), 0)::bigint AS fleet_count,
    COALESCE((
      SELECT COUNT(DISTINCT uc.user_id)
      FROM public.user_credentials uc
      WHERE uc.company_id = c.id
        AND uc.is_active = true
    ), 0)::bigint AS active_users,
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
$function$;

-- Fix super-admin authorization for financial trends
CREATE OR REPLACE FUNCTION public.get_financial_trends(session_token text, months_back integer DEFAULT 6)
RETURNS TABLE(month text, revenue numeric, expenses numeric, profit numeric, period_start date, period_end date)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  IF NOT public.is_super_admin_user_identifier(v_user) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can access financial trends';
  END IF;

  RETURN QUERY
  WITH monthly_data AS (
    SELECT DATE_TRUNC('month', generate_series(
      CURRENT_DATE - (months_back || ' months')::interval,
      CURRENT_DATE,
      '1 month'::interval
    )) AS month_start
  )
  SELECT
    TO_CHAR(md.month_start, 'Mon') AS month,
    COALESCE((
      SELECT SUM(o.total_amount)
      FROM public.orders o
      WHERE DATE_TRUNC('month', o.created_at) = md.month_start
    ), 0) AS revenue,
    COALESCE((
      SELECT SUM(
        COALESCE(dl.driver_wage, 0) +
        COALESCE(dl.loading_unloading_cost, 0) +
        COALESCE(dl.toll_charges, 0)
      )
      FROM public.dispatch_logs dl
      WHERE DATE_TRUNC('month', dl.dispatch_time) = md.month_start
    ), 0) AS expenses,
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
$function$;

-- Fix super-admin authorization for growth metrics
CREATE OR REPLACE FUNCTION public.get_growth_metrics(session_token text)
RETURNS TABLE(metric text, current_value numeric, previous_value numeric, change_percentage numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user text;
  v_valid boolean;
  current_month_start date := DATE_TRUNC('month', CURRENT_DATE)::date;
  previous_month_start date := (DATE_TRUNC('month', CURRENT_DATE) - '1 month'::interval)::date;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  IF NOT public.is_super_admin_user_identifier(v_user) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can access growth metrics';
  END IF;

  RETURN QUERY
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
$function$;

-- Fix super-admin authorization for system settings read
CREATE OR REPLACE FUNCTION public.get_system_settings(session_token text)
RETURNS TABLE(key text, value jsonb, created_at timestamp with time zone, updated_at timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  IF NOT public.is_super_admin_user_identifier(v_user) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can access system settings';
  END IF;

  RETURN QUERY
  SELECT ss.key, ss.value, ss.created_at, ss.updated_at
  FROM public.system_settings ss
  ORDER BY ss.key;
END;
$function$;

-- Fix super-admin authorization for system settings write
CREATE OR REPLACE FUNCTION public.upsert_system_setting(session_token text, setting_key text, setting_value jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  IF NOT public.is_super_admin_user_identifier(v_user) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can modify system settings';
  END IF;

  INSERT INTO public.system_settings (key, value, updated_at)
  VALUES (setting_key, setting_value, now())
  ON CONFLICT (key)
  DO UPDATE SET
    value = EXCLUDED.value,
    updated_at = EXCLUDED.updated_at;
END;
$function$;

-- Fix super-admin authorization for user assignment actions
CREATE OR REPLACE FUNCTION public.assign_user_to_company(session_token text, user_identifier text, target_company_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id text;
  v_is_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  IF NOT public.is_super_admin_user_identifier(v_user_id) THEN
    RAISE EXCEPTION 'Only super admins can assign users to companies';
  END IF;

  UPDATE public.user_credentials
  SET company_id = target_company_id,
      updated_at = now()
  WHERE user_id = user_identifier
    AND is_active = true;

  IF NOT FOUND THEN
    UPDATE public.user_credentials
    SET company_id = target_company_id,
        updated_at = now()
    WHERE email = user_identifier
      AND is_active = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'User not found';
    END IF;
  END IF;

  UPDATE public.user_profiles
  SET company_id = target_company_id,
      updated_at = now()
  WHERE credential_user_id = user_identifier
    AND is_active = true;

  RETURN true;
END;
$function$;