CREATE OR REPLACE FUNCTION public.validate_session_token(token TEXT)
RETURNS TABLE(is_valid BOOLEAN, user_id TEXT, company_id UUID)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_session public.user_sessions%ROWTYPE;
  v_valid_until TIMESTAMPTZ;
BEGIN
  IF token IS NULL OR btrim(token) = '' THEN
    RETURN QUERY SELECT false, NULL::TEXT, NULL::UUID;
    RETURN;
  END IF;

  SELECT us.*
  INTO v_session
  FROM public.user_sessions us
  WHERE us.session_token = token
  ORDER BY us.created_at DESC NULLS LAST
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::TEXT, NULL::UUID;
    RETURN;
  END IF;

  -- Sliding validity window: remain valid while actively used,
  -- and allow up to 7 days inactivity before hard expiry.
  v_valid_until := GREATEST(
    COALESCE(v_session.expires_at, v_session.created_at),
    COALESCE(v_session.last_accessed, v_session.created_at) + interval '7 days'
  );

  IF v_valid_until <= now() THEN
    RETURN QUERY SELECT false, v_session.user_id, v_session.company_id;
    RETURN;
  END IF;

  -- Touch session on successful validation.
  UPDATE public.user_sessions
  SET
    last_accessed = now(),
    expires_at = GREATEST(COALESCE(expires_at, now()), now() + interval '24 hours')
  WHERE id = v_session.id;

  RETURN QUERY SELECT true, v_session.user_id, v_session.company_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_user_session(input_user_id text)
RETURNS TABLE(session_token text, user_uuid uuid, company_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
    v_user_uuid UUID;
    v_company_id UUID;
    v_token TEXT;
    v_normalized_user_id TEXT;
    v_canonical_user_id TEXT;
BEGIN
    v_normalized_user_id := lower(btrim(COALESCE(input_user_id, '')));

    IF v_normalized_user_id = '' THEN
      RAISE EXCEPTION 'User not found';
    END IF;

    -- Primary path: credential users
    SELECT uc.user_id, uc.user_uuid, uc.company_id
    INTO v_canonical_user_id, v_user_uuid, v_company_id
    FROM public.user_credentials uc
    WHERE lower(btrim(uc.user_id)) = v_normalized_user_id
      AND uc.is_active = true
    LIMIT 1;

    -- Fallback path: system admins
    IF v_user_uuid IS NULL THEN
      SELECT
        v_normalized_user_id,
        sa.id,
        NULL::UUID
      INTO
        v_canonical_user_id,
        v_user_uuid,
        v_company_id
      FROM public.system_admins sa
      WHERE sa.is_active = true
        AND sa.deleted_at IS NULL
        AND (sa.locked_until IS NULL OR sa.locked_until <= now())
        AND (
          lower(btrim(sa.email)) = v_normalized_user_id
          OR lower(split_part(sa.email, '@', 1)) = v_normalized_user_id
        )
      LIMIT 1;
    END IF;

    IF v_user_uuid IS NULL THEN
      RAISE EXCEPTION 'User not found';
    END IF;

    v_token := encode(extensions.gen_random_bytes(32), 'hex');

    INSERT INTO public.user_sessions (
        id,
        user_id,
        session_token,
        user_id_uuid,
        company_id,
        expires_at,
        created_at,
        last_accessed
    )
    VALUES (
        gen_random_uuid(),
        v_canonical_user_id,
        v_token,
        v_user_uuid,
        v_company_id,
        now() + interval '7 days',
        now(),
        now()
    );

    RETURN QUERY SELECT v_token, v_user_uuid, v_company_id;
END;
$function$;