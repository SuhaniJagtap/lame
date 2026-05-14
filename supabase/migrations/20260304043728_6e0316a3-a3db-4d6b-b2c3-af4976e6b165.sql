
DROP FUNCTION IF EXISTS public.validate_session_token(text);

CREATE OR REPLACE FUNCTION public.validate_session_token(token text)
RETURNS TABLE(is_valid boolean, user_uuid uuid, company_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT
        (us.expires_at > now()) AS is_valid,
        us.user_id_uuid,
        us.company_id
    FROM user_sessions us
    WHERE us.session_token = token;
END;
$$;
