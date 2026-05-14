DROP FUNCTION IF EXISTS public.validate_session_token(text);

CREATE OR REPLACE FUNCTION public.validate_session_token(token text)
RETURNS TABLE(is_valid boolean, user_id text, company_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    (us.expires_at > now()) AS is_valid,
    us.user_id,
    us.company_id
  FROM public.user_sessions us
  WHERE us.session_token = token
  ORDER BY us.created_at DESC NULLS LAST
  LIMIT 1;
END;
$$;