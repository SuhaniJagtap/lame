-- Make validate_session_token roll the DB expiry forward on each successful validation
-- This aligns DB session expiry with the 7-day rolling local expiry used by the client.

CREATE OR REPLACE FUNCTION public.validate_session_token(token text)
RETURNS TABLE (is_valid boolean, user_id text, company_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ctx record;
BEGIN
  SELECT * INTO v_ctx FROM public.get_session_context(token) LIMIT 1;
  IF v_ctx IS NULL OR NOT COALESCE(v_ctx.is_valid, false) THEN
    RETURN QUERY SELECT false, NULL::text, NULL::uuid;
    RETURN;
  END IF;

  -- Roll the DB expiry forward by 7 days on each successful validation
  UPDATE public.user_sessions
     SET expires_at = now() + interval '7 days',
         last_accessed = now()
   WHERE session_token = token;

  RETURN QUERY SELECT true, v_ctx.user_identifier, v_ctx.company_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.validate_session_token(text) TO anon, authenticated, service_role;

-- Also extend any sessions that expired in the last 7 days so currently-logged-in users
-- (who have a still-valid local session) can resume without re-authenticating.
UPDATE public.user_sessions
   SET expires_at = now() + interval '7 days',
       last_accessed = now()
 WHERE expires_at < now()
   AND expires_at > now() - interval '7 days';