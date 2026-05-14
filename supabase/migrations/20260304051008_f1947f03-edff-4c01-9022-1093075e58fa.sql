
-- Make user_id_uuid nullable for super admin sessions
ALTER TABLE public.user_sessions ALTER COLUMN user_id_uuid DROP NOT NULL;

-- Update the validation trigger to enforce NOT NULL for non-super-admin users
CREATE OR REPLACE FUNCTION public.validate_session_company_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Check if this is a system admin session
  IF EXISTS (
    SELECT 1 FROM public.system_admins sa
    WHERE sa.id = NEW.user_id_uuid
      AND sa.is_active = true
      AND sa.deleted_at IS NULL
  ) OR (
    -- Also allow if user_id_uuid is NULL but user_id matches a system admin
    NEW.user_id_uuid IS NULL AND EXISTS (
      SELECT 1 FROM public.system_admins sa
      WHERE sa.is_active = true
        AND sa.deleted_at IS NULL
        AND (
          lower(btrim(sa.email)) = lower(btrim(NEW.user_id))
          OR lower(split_part(sa.email, '@', 1)) = lower(btrim(NEW.user_id))
        )
    )
  ) THEN
    -- Super admin: allow NULL company_id and NULL user_id_uuid
    RETURN NEW;
  END IF;

  -- Non-super-admin: enforce NOT NULL on company_id
  IF NEW.company_id IS NULL THEN
    RAISE EXCEPTION 'null value in column "company_id" violates not-null constraint for non-super-admin users';
  END IF;

  -- Non-super-admin: enforce NOT NULL on user_id_uuid
  IF NEW.user_id_uuid IS NULL THEN
    RAISE EXCEPTION 'null value in column "user_id_uuid" violates not-null constraint for non-super-admin users';
  END IF;

  RETURN NEW;
END;
$$;

-- Update create_user_session to set user_id_uuid = NULL for super admins
CREATE OR REPLACE FUNCTION public.create_user_session(input_user_id TEXT)
RETURNS TABLE(session_token TEXT, user_uuid UUID, company_id UUID)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE
    v_user_uuid UUID;
    v_company_id UUID;
    v_token TEXT;
    v_normalized_user_id TEXT;
    v_canonical_user_id TEXT;
    v_is_system_admin BOOLEAN := false;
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
        lower(split_part(sa.email, '@', 1)),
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

      IF v_user_uuid IS NOT NULL THEN
        v_is_system_admin := true;
      END IF;
    END IF;

    IF v_user_uuid IS NULL AND NOT v_is_system_admin THEN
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
        created_at
    )
    VALUES (
        gen_random_uuid(),
        v_canonical_user_id,
        v_token,
        CASE WHEN v_is_system_admin THEN NULL ELSE v_user_uuid END,
        v_company_id,
        now() + interval '24 hours',
        now()
    );

    RETURN QUERY SELECT v_token, v_user_uuid, v_company_id;
END;
$$;
