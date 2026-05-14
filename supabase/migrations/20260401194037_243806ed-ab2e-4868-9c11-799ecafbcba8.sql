
-- Drop the function with old signature first
DROP FUNCTION IF EXISTS public.validate_session_server_side(text);

-- Recreate with correct signature
CREATE OR REPLACE FUNCTION public.validate_session_server_side(p_session_token TEXT)
RETURNS TABLE(is_valid BOOLEAN, user_id TEXT, company_id UUID, user_role TEXT, user_name TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session public.user_sessions%ROWTYPE;
  v_valid_until TIMESTAMPTZ;
  v_credential_user_id TEXT;
  v_role TEXT;
  v_name TEXT;
BEGIN
  IF p_session_token IS NULL OR btrim(p_session_token) = '' THEN
    RETURN QUERY SELECT false, NULL::TEXT, NULL::UUID, NULL::TEXT, NULL::TEXT;
    RETURN;
  END IF;

  SELECT us.* INTO v_session
  FROM public.user_sessions us
  WHERE us.session_token = p_session_token
  ORDER BY us.created_at DESC NULLS LAST
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::TEXT, NULL::UUID, NULL::TEXT, NULL::TEXT;
    RETURN;
  END IF;

  -- Look up credential user_id from user_id_uuid
  SELECT uc.user_id INTO v_credential_user_id
  FROM public.user_credentials uc
  WHERE uc.user_uuid = v_session.user_id_uuid;

  IF v_credential_user_id IS NULL THEN
    SELECT sa.email INTO v_credential_user_id
    FROM public.system_admins sa
    WHERE sa.id = v_session.user_id_uuid AND sa.is_active = true;
  END IF;

  v_valid_until := GREATEST(
    COALESCE(v_session.expires_at, v_session.created_at),
    COALESCE(v_session.last_accessed, v_session.created_at) + interval '7 days'
  );

  IF v_valid_until <= now() THEN
    RETURN QUERY SELECT false, v_credential_user_id, v_session.company_id, NULL::TEXT, NULL::TEXT;
    RETURN;
  END IF;

  UPDATE public.user_sessions
  SET last_accessed = now(),
      expires_at = GREATEST(COALESCE(expires_at, now()), now() + interval '24 hours')
  WHERE id = v_session.id;

  SELECT up.role::TEXT, up.name INTO v_role, v_name
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_credential_user_id AND up.is_active = true
  LIMIT 1;

  IF v_role IS NULL THEN
    SELECT 'super_admin', sa.full_name INTO v_role, v_name
    FROM public.system_admins sa
    WHERE sa.id = v_session.user_id_uuid AND sa.is_active = true;
  END IF;

  RETURN QUERY SELECT true, v_credential_user_id, v_session.company_id, v_role, v_name;
END;
$$;

-- Also fix the validate_session_company_id trigger to allow NULL company_id for super admins
CREATE OR REPLACE FUNCTION public.validate_session_company_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow NULL company_id for system admins (super admins)
  IF NEW.company_id IS NULL THEN
    IF EXISTS (
      SELECT 1 FROM public.system_admins sa
      WHERE sa.id = NEW.user_id_uuid AND sa.is_active = true
    ) THEN
      RETURN NEW;
    ELSE
      RAISE EXCEPTION 'company_id cannot be NULL for non-super-admin users';
    END IF;
  END IF;

  -- Ensure user belongs to company
  IF NOT EXISTS (
    SELECT 1 FROM public.user_credentials uc
    WHERE uc.user_uuid = NEW.user_id_uuid AND uc.company_id = NEW.company_id
  ) THEN
    RAISE EXCEPTION 'Invalid company_id for this user';
  END IF;

  RETURN NEW;
END;
$$;
