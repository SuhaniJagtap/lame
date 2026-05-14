
CREATE OR REPLACE FUNCTION public.get_session_context(p_session_token text)
RETURNS TABLE (
  is_valid boolean,
  user_uuid uuid,
  user_identifier text,
  company_id uuid,
  user_role text,
  is_super_admin boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id_uuid uuid;
  v_company_id uuid;
  v_expires timestamptz;
  v_user_identifier text;
  v_role text;
  v_is_super boolean := false;
BEGIN
  IF p_session_token IS NULL OR length(btrim(p_session_token)) = 0 THEN
    RETURN QUERY SELECT false, NULL::uuid, NULL::text, NULL::uuid, NULL::text, false;
    RETURN;
  END IF;

  SELECT s.user_id_uuid, s.company_id, s.expires_at
    INTO v_user_id_uuid, v_company_id, v_expires
  FROM public.user_sessions s
  WHERE s.session_token = p_session_token
  LIMIT 1;

  IF v_user_id_uuid IS NULL OR v_expires < now() THEN
    RETURN QUERY SELECT false, NULL::uuid, NULL::text, NULL::uuid, NULL::text, false;
    RETURN;
  END IF;

  -- Check if super admin
  SELECT true, sa.email, COALESCE(sa.role, 'super_admin')
    INTO v_is_super, v_user_identifier, v_role
  FROM public.system_admins sa
  WHERE sa.id = v_user_id_uuid AND sa.is_active = true
  LIMIT 1;

  IF COALESCE(v_is_super, false) THEN
    RETURN QUERY SELECT true, v_user_id_uuid, v_user_identifier, v_company_id, v_role, true;
    RETURN;
  END IF;

  -- Regular user: resolve identifier and (fallback) company
  SELECT uc.user_id, COALESCE(u.role, up.role::text, 'user'),
         COALESCE(v_company_id, u.company_id, up.company_id)
    INTO v_user_identifier, v_role, v_company_id
  FROM public.user_credentials uc
  LEFT JOIN public.users u ON u.id = uc.user_uuid
  LEFT JOIN public.user_profiles up ON up.user_id = uc.user_uuid
  WHERE uc.user_uuid = v_user_id_uuid
  LIMIT 1;

  RETURN QUERY SELECT true, v_user_id_uuid, v_user_identifier, v_company_id, COALESCE(v_role, 'user'), false;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_session_context(text) TO anon, authenticated, service_role;

-- Refresh validate_session_token to use the helper (and the correct column)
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
  RETURN QUERY SELECT true, v_ctx.user_identifier, v_ctx.company_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.validate_session_token(text) TO anon, authenticated, service_role;
