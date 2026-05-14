-- Fix super-admin session inserts while preserving strict validation for non-admin users

-- 1) Remove FKs that cannot represent system_admin identities
ALTER TABLE public.user_sessions
  DROP CONSTRAINT IF EXISTS user_sessions_user_fk,
  DROP CONSTRAINT IF EXISTS user_sessions_user_id_fkey;

-- 2) user_id_uuid should always be present (credential users + system admins)
ALTER TABLE public.user_sessions
  ALTER COLUMN user_id_uuid SET NOT NULL;

-- 3) Enforce conditional integrity with trigger-based validation
CREATE OR REPLACE FUNCTION public.validate_session_company_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_is_system_admin BOOLEAN := false;
BEGIN
  -- User UUID must always be present
  IF NEW.user_id_uuid IS NULL THEN
    RAISE EXCEPTION 'null value in column "user_id_uuid" violates not-null constraint';
  END IF;

  -- Resolve whether the session belongs to an active system admin
  SELECT EXISTS (
    SELECT 1
    FROM public.system_admins sa
    WHERE sa.id = NEW.user_id_uuid
      AND sa.is_active = true
      AND sa.deleted_at IS NULL
  )
  INTO v_is_system_admin;

  IF v_is_system_admin THEN
    -- Super admins bypass company scoping
    IF NEW.company_id IS NOT NULL THEN
      RAISE EXCEPTION 'super-admin sessions must not have company_id';
    END IF;

    -- Ensure identifier belongs to the same admin (email or local-part)
    IF NEW.user_id IS NULL OR btrim(NEW.user_id) = '' THEN
      RAISE EXCEPTION 'super-admin sessions require a non-empty user_id';
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM public.system_admins sa
      WHERE sa.id = NEW.user_id_uuid
        AND sa.is_active = true
        AND sa.deleted_at IS NULL
        AND (
          lower(btrim(sa.email)) = lower(btrim(NEW.user_id))
          OR lower(split_part(sa.email, '@', 1)) = lower(btrim(NEW.user_id))
        )
    ) THEN
      RAISE EXCEPTION 'super-admin session user_id does not match the system admin identity';
    END IF;

    RETURN NEW;
  END IF;

  -- Non-super-admin users must remain strictly company-scoped
  IF NEW.company_id IS NULL THEN
    RAISE EXCEPTION 'null value in column "company_id" violates not-null constraint for non-super-admin users';
  END IF;

  IF NEW.user_id IS NULL OR btrim(NEW.user_id) = '' THEN
    RAISE EXCEPTION 'null or empty value in column "user_id" violates constraints for non-super-admin users';
  END IF;

  -- Validate against active credential mapping
  IF NOT EXISTS (
    SELECT 1
    FROM public.user_credentials uc
    WHERE lower(btrim(uc.user_id)) = lower(btrim(NEW.user_id))
      AND uc.user_uuid = NEW.user_id_uuid
      AND uc.company_id = NEW.company_id
      AND uc.is_active = true
  ) THEN
    RAISE EXCEPTION 'invalid session identity: user_id/user_id_uuid/company_id mismatch for credential user';
  END IF;

  RETURN NEW;
END;
$$;

-- 4) Ensure trigger exists and points to the updated validator
DROP TRIGGER IF EXISTS trg_validate_session_company_id ON public.user_sessions;
CREATE TRIGGER trg_validate_session_company_id
BEFORE INSERT OR UPDATE ON public.user_sessions
FOR EACH ROW
EXECUTE FUNCTION public.validate_session_company_id();

-- 5) Insert system-admin UUID directly (no NULL workaround)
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
        created_at
    )
    VALUES (
        gen_random_uuid(),
        v_canonical_user_id,
        v_token,
        v_user_uuid,
        v_company_id,
        now() + interval '24 hours',
        now()
    );

    RETURN QUERY SELECT v_token, v_user_uuid, v_company_id;
END;
$$;