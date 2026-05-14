
DROP FUNCTION IF EXISTS public.get_drivers(text) CASCADE;
DROP FUNCTION IF EXISTS public.get_chemical_inventory(text) CASCADE;
DROP FUNCTION IF EXISTS public.get_dispatch_logs(text) CASCADE;
DROP FUNCTION IF EXISTS public.get_issues(text) CASCADE;
DROP FUNCTION IF EXISTS public.get_customers(text) CASCADE;
DROP FUNCTION IF EXISTS public.get_orders(text) CASCADE;
DROP FUNCTION IF EXISTS public.get_support_tickets(text) CASCADE;
DROP FUNCTION IF EXISTS public.get_customer_interactions(text) CASCADE;
DROP FUNCTION IF EXISTS public.get_compliance_documents(text) CASCADE;
DROP FUNCTION IF EXISTS public.get_recommendation_implementations(text) CASCADE;
DROP FUNCTION IF EXISTS public.get_audit_logs(text) CASCADE;
DROP FUNCTION IF EXISTS public.get_trip_analysis_data(text) CASCADE;

-- Recreate all data loaders
CREATE FUNCTION public.get_drivers(session_token text)
RETURNS SETOF public.drivers
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_ctx record;
BEGIN
  SELECT * INTO v_ctx FROM public.get_session_context(session_token) LIMIT 1;
  IF NOT COALESCE(v_ctx.is_valid, false) THEN RETURN; END IF;
  RETURN QUERY SELECT * FROM public.drivers d
  WHERE v_ctx.is_super_admin OR d.company_id = v_ctx.company_id
  ORDER BY d.created_at DESC;
END; $$;
GRANT EXECUTE ON FUNCTION public.get_drivers(text) TO anon, authenticated;

CREATE FUNCTION public.get_chemical_inventory(session_token text)
RETURNS SETOF public.chemical_inventory
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_ctx record;
BEGIN
  SELECT * INTO v_ctx FROM public.get_session_context(session_token) LIMIT 1;
  IF NOT COALESCE(v_ctx.is_valid, false) THEN RETURN; END IF;
  RETURN QUERY SELECT * FROM public.chemical_inventory c
  WHERE v_ctx.is_super_admin OR c.company_id = v_ctx.company_id
  ORDER BY c.created_at DESC;
END; $$;
GRANT EXECUTE ON FUNCTION public.get_chemical_inventory(text) TO anon, authenticated;

CREATE FUNCTION public.get_dispatch_logs(session_token text)
RETURNS SETOF public.dispatch_logs
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_ctx record;
BEGIN
  SELECT * INTO v_ctx FROM public.get_session_context(session_token) LIMIT 1;
  IF NOT COALESCE(v_ctx.is_valid, false) THEN RETURN; END IF;
  RETURN QUERY SELECT * FROM public.dispatch_logs d
  WHERE v_ctx.is_super_admin OR d.company_id = v_ctx.company_id
  ORDER BY d.dispatch_time DESC;
END; $$;
GRANT EXECUTE ON FUNCTION public.get_dispatch_logs(text) TO anon, authenticated;

CREATE FUNCTION public.get_issues(session_token text)
RETURNS SETOF public.issues
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_ctx record;
BEGIN
  SELECT * INTO v_ctx FROM public.get_session_context(session_token) LIMIT 1;
  IF NOT COALESCE(v_ctx.is_valid, false) THEN RETURN; END IF;
  RETURN QUERY SELECT * FROM public.issues i
  WHERE v_ctx.is_super_admin OR i.company_id = v_ctx.company_id
  ORDER BY i.reported_at DESC;
END; $$;
GRANT EXECUTE ON FUNCTION public.get_issues(text) TO anon, authenticated;

CREATE FUNCTION public.get_customers(session_token text)
RETURNS SETOF public.customers
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_ctx record;
BEGIN
  SELECT * INTO v_ctx FROM public.get_session_context(session_token) LIMIT 1;
  IF NOT COALESCE(v_ctx.is_valid, false) THEN RETURN; END IF;
  RETURN QUERY SELECT * FROM public.customers c
  WHERE v_ctx.is_super_admin OR c.company_id = v_ctx.company_id
  ORDER BY c.created_at DESC;
END; $$;
GRANT EXECUTE ON FUNCTION public.get_customers(text) TO anon, authenticated;

CREATE FUNCTION public.get_orders(session_token text)
RETURNS SETOF public.orders
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_ctx record;
BEGIN
  SELECT * INTO v_ctx FROM public.get_session_context(session_token) LIMIT 1;
  IF NOT COALESCE(v_ctx.is_valid, false) THEN RETURN; END IF;
  RETURN QUERY SELECT * FROM public.orders o
  WHERE v_ctx.is_super_admin OR o.company_id = v_ctx.company_id
  ORDER BY o.created_at DESC;
END; $$;
GRANT EXECUTE ON FUNCTION public.get_orders(text) TO anon, authenticated;

CREATE FUNCTION public.get_support_tickets(session_token text)
RETURNS SETOF public.support_tickets
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_ctx record;
BEGIN
  SELECT * INTO v_ctx FROM public.get_session_context(session_token) LIMIT 1;
  IF NOT COALESCE(v_ctx.is_valid, false) THEN RETURN; END IF;
  RETURN QUERY SELECT * FROM public.support_tickets s
  WHERE v_ctx.is_super_admin OR s.company_id = v_ctx.company_id
  ORDER BY s.created_at DESC;
END; $$;
GRANT EXECUTE ON FUNCTION public.get_support_tickets(text) TO anon, authenticated;

CREATE FUNCTION public.get_customer_interactions(session_token text)
RETURNS SETOF public.customer_interactions
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_ctx record;
BEGIN
  SELECT * INTO v_ctx FROM public.get_session_context(session_token) LIMIT 1;
  IF NOT COALESCE(v_ctx.is_valid, false) THEN RETURN; END IF;
  RETURN QUERY SELECT * FROM public.customer_interactions ci
  WHERE v_ctx.is_super_admin OR ci.company_id = v_ctx.company_id
  ORDER BY ci.created_at DESC;
END; $$;
GRANT EXECUTE ON FUNCTION public.get_customer_interactions(text) TO anon, authenticated;

CREATE FUNCTION public.get_compliance_documents(session_token text)
RETURNS SETOF public.compliance_documents
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_ctx record;
BEGIN
  SELECT * INTO v_ctx FROM public.get_session_context(session_token) LIMIT 1;
  IF NOT COALESCE(v_ctx.is_valid, false) THEN RETURN; END IF;
  RETURN QUERY SELECT * FROM public.compliance_documents cd
  WHERE v_ctx.is_super_admin OR cd.company_id = v_ctx.company_id
  ORDER BY cd.created_at DESC;
END; $$;
GRANT EXECUTE ON FUNCTION public.get_compliance_documents(text) TO anon, authenticated;

CREATE FUNCTION public.get_recommendation_implementations(session_token text)
RETURNS SETOF public.recommendation_implementations
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_ctx record;
BEGIN
  SELECT * INTO v_ctx FROM public.get_session_context(session_token) LIMIT 1;
  IF NOT COALESCE(v_ctx.is_valid, false) THEN RETURN; END IF;
  RETURN QUERY SELECT * FROM public.recommendation_implementations r
  WHERE v_ctx.is_super_admin OR r.company_id = v_ctx.company_id
  ORDER BY r.created_at DESC;
END; $$;
GRANT EXECUTE ON FUNCTION public.get_recommendation_implementations(text) TO anon, authenticated;

CREATE FUNCTION public.get_audit_logs(session_token text)
RETURNS SETOF public.audit_logs
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_ctx record;
BEGIN
  SELECT * INTO v_ctx FROM public.get_session_context(session_token) LIMIT 1;
  IF NOT COALESCE(v_ctx.is_valid, false) THEN RETURN; END IF;
  RETURN QUERY SELECT * FROM public.audit_logs a
  WHERE v_ctx.is_super_admin OR a.company_id = v_ctx.company_id
  ORDER BY a.created_at DESC LIMIT 1000;
END; $$;
GRANT EXECUTE ON FUNCTION public.get_audit_logs(text) TO anon, authenticated;

CREATE FUNCTION public.get_trip_analysis_data(session_token text)
RETURNS SETOF public.trip_analysis
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_ctx record;
BEGIN
  SELECT * INTO v_ctx FROM public.get_session_context(session_token) LIMIT 1;
  IF NOT COALESCE(v_ctx.is_valid, false) THEN RETURN; END IF;
  RETURN QUERY SELECT * FROM public.trip_analysis t
  WHERE v_ctx.is_super_admin OR t.company_id = v_ctx.company_id
  ORDER BY t.created_at DESC;
END; $$;
GRANT EXECUTE ON FUNCTION public.get_trip_analysis_data(text) TO anon, authenticated;
