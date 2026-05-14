
CREATE OR REPLACE FUNCTION public.get_billing_history(session_token text)
RETURNS SETOF public.billing_history
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;
  RETURN QUERY
  SELECT * FROM public.billing_history
  WHERE company_id = v_company
  ORDER BY created_at DESC;
END $$;

CREATE OR REPLACE FUNCTION public.get_active_subscription_plans(session_token text)
RETURNS SETOF public.subscription_plans
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE v_company uuid;
BEGIN
  -- Plans are global to all companies; we still gate behind a valid session
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;
  RETURN QUERY
  SELECT * FROM public.subscription_plans
  WHERE is_active = true
  ORDER BY price ASC;
END $$;

CREATE OR REPLACE FUNCTION public.get_current_subscription(session_token text)
RETURNS SETOF public.subscribers
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;
  RETURN QUERY
  SELECT * FROM public.subscribers
  WHERE company_id = v_company
  ORDER BY created_at DESC
  LIMIT 1;
END $$;
