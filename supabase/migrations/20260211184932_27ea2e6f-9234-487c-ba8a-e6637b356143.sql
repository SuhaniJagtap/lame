DROP FUNCTION IF EXISTS public.get_users_with_companies(text);

CREATE OR REPLACE FUNCTION public.get_users_with_companies(session_token text)
 RETURNS TABLE(id uuid, name text, email text, phone text, role text, location_id uuid, permissions jsonb, is_active boolean, created_at timestamp with time zone, updated_at timestamp with time zone, credential_user_id text, source text, company_id uuid, company_name text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id UUID;
  v_user_role TEXT;
  v_user_company_id UUID;
  v_user_permissions JSONB;
BEGIN
  SELECT uc.id, uc.role::TEXT, uc.company_id, uc.permissions
  INTO v_user_id, v_user_role, v_user_company_id, v_user_permissions
  FROM user_credentials uc
  INNER JOIN user_sessions us ON us.user_id = uc.user_id
  WHERE us.session_token = get_users_with_companies.session_token
    AND us.expires_at > NOW()
    AND uc.is_active = true;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired session';
  END IF;

  IF v_user_role = 'super_admin' THEN
    RETURN QUERY
    SELECT 
      uc.id,
      uc.name,
      uc.email,
      uc.phone,
      uc.role::TEXT,
      NULL::UUID AS location_id,
      uc.permissions,
      uc.is_active,
      uc.created_at,
      uc.updated_at,
      uc.user_id AS credential_user_id,
      'credential'::TEXT AS source,
      uc.company_id,
      c.name AS company_name
    FROM user_credentials uc
    LEFT JOIN companies c ON c.id = uc.company_id
    ORDER BY uc.created_at DESC;
    RETURN;
  END IF;

  IF v_user_role = 'owner' OR (v_user_permissions->>'can_manage_users')::BOOLEAN = true THEN
    IF v_user_company_id IS NULL THEN
      RAISE EXCEPTION 'User has no company assigned';
    END IF;

    RETURN QUERY
    SELECT 
      uc.id,
      uc.name,
      uc.email,
      uc.phone,
      uc.role::TEXT,
      NULL::UUID AS location_id,
      uc.permissions,
      uc.is_active,
      uc.created_at,
      uc.updated_at,
      uc.user_id AS credential_user_id,
      'credential'::TEXT AS source,
      uc.company_id,
      c.name AS company_name
    FROM user_credentials uc
    LEFT JOIN companies c ON c.id = uc.company_id
    WHERE uc.company_id = v_user_company_id
    ORDER BY uc.created_at DESC;
    RETURN;
  END IF;

  RAISE EXCEPTION 'Unauthorized to view users';
END;
$function$;