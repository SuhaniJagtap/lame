
DROP FUNCTION IF EXISTS public.create_user_session(TEXT);

CREATE FUNCTION public.create_user_session(
    input_user_id TEXT
)
RETURNS TABLE (
    session_token TEXT,
    user_uuid UUID,
    company_id UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user_uuid UUID;
    v_company_id UUID;
    v_token TEXT;
BEGIN
    SELECT uc.user_uuid, uc.company_id
    INTO v_user_uuid, v_company_id
    FROM user_credentials uc
    WHERE uc.user_id = input_user_id;

    IF v_user_uuid IS NULL THEN
        RAISE EXCEPTION 'User not found';
    END IF;

    v_token := encode(extensions.gen_random_bytes(32), 'hex');

    INSERT INTO user_sessions (
        id,
        user_id,
        session_token,
        user_id_uuid,
        company_id,
        expires_at,
        created_at
    )
    VALUES (
        gen_random_uuid(),
        input_user_id,
        v_token,
        v_user_uuid,
        v_company_id,
        now() + interval '24 hours',
        now()
    );

    RETURN QUERY SELECT v_token, v_user_uuid, v_company_id;
END;
$$;
