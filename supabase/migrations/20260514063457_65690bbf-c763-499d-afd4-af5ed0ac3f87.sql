CREATE OR REPLACE FUNCTION public.create_user_session(input_user_id text)
 RETURNS TABLE(session_token text, user_uuid uuid, company_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_user_uuid UUID;
    v_company_id UUID;
    v_token TEXT;
    v_normalized TEXT;
BEGIN
    v_normalized := lower(btrim(COALESCE(input_user_id, '')));

    -- Primary: company credential users
    SELECT uc.user_uuid, uc.company_id
    INTO v_user_uuid, v_company_id
    FROM public.user_credentials uc
    WHERE lower(btrim(uc.user_id)) = v_normalized
      AND uc.is_active = true
    LIMIT 1;

    -- Fallback: system admins (login via email or local-part)
    IF v_user_uuid IS NULL THEN
        SELECT sa.id, NULL::uuid
        INTO v_user_uuid, v_company_id
        FROM public.system_admins sa
        WHERE sa.is_active = true
          AND sa.deleted_at IS NULL
          AND (
            lower(btrim(sa.email)) = v_normalized
            OR lower(split_part(sa.email, '@', 1)) = v_normalized
          )
        LIMIT 1;
    END IF;

    IF v_user_uuid IS NULL THEN
        RAISE EXCEPTION 'User not found';
    END IF;

    v_token := gen_random_uuid()::text;

    INSERT INTO public.user_sessions (
        id, session_token, user_id_uuid, company_id, expires_at, created_at
    ) VALUES (
        gen_random_uuid(), v_token, v_user_uuid, v_company_id,
        now() + interval '7 days', now()
    );

    RETURN QUERY SELECT v_token, v_user_uuid, v_company_id;
END;
$function$;