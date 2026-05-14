DROP FUNCTION IF EXISTS public.validate_session_server_side(TEXT);

CREATE FUNCTION public.validate_session_server_side(p_session_token TEXT)
RETURNS TABLE(
  is_valid BOOLEAN,
  user_id UUID,
  user_name TEXT,
  user_email TEXT,
  user_role user_role,
  expires_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    (us.expires_at > now()) AS is_valid,
    us.user_id_uuid AS user_id,
    COALESCE(up.name, u.full_name) AS user_name,
    COALESCE(up.email, u.email) AS user_email,
    CASE
      WHEN up.role IS NOT NULL THEN up.role
      WHEN u.role IN ('owner', 'manager', 'technician', 'fleet_manager', 'compliance_officer', 'driver', 'super_admin')
        THEN u.role::user_role
      ELSE NULL::user_role
    END AS user_role,
    us.expires_at
  FROM public.user_sessions us
  LEFT JOIN public.users u
    ON u.id = us.user_id_uuid
  LEFT JOIN public.user_profiles up
    ON up.credential_user_id = us.user_id
  WHERE us.session_token = p_session_token
  ORDER BY us.created_at DESC NULLS LAST
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY
    SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::user_role, NULL::TIMESTAMPTZ;
  END IF;
END;
$$;