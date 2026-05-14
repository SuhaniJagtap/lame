
CREATE OR REPLACE FUNCTION public.get_recommendation_history(session_token text)
RETURNS SETOF public.recommendation_history
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;
  RETURN QUERY
  SELECT * FROM public.recommendation_history
  WHERE company_id = v_company
  ORDER BY generated_at DESC;
END $$;
