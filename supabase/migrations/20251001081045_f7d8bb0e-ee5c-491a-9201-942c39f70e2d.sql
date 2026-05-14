-- Drop existing policies first
DROP POLICY IF EXISTS "Super admins can view system settings" ON public.system_settings;
DROP POLICY IF EXISTS "Super admins can manage system settings" ON public.system_settings;

-- Create RPC functions for system settings management
CREATE OR REPLACE FUNCTION public.get_system_settings(session_token text)
RETURNS TABLE(key text, value jsonb, created_at timestamp with time zone, updated_at timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Check if user is super admin
  IF NOT EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.credential_user_id = v_user
      AND up.is_active = true
      AND up.role = 'super_admin'
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can access system settings';
  END IF;

  -- Return system settings
  RETURN QUERY
  SELECT ss.key, ss.value, ss.created_at, ss.updated_at
  FROM public.system_settings ss
  ORDER BY ss.key;
END;
$$;

CREATE OR REPLACE FUNCTION public.upsert_system_setting(
  session_token text,
  setting_key text,
  setting_value jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Check if user is super admin
  IF NOT EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.credential_user_id = v_user
      AND up.is_active = true
      AND up.role = 'super_admin'
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can modify system settings';
  END IF;

  -- Upsert the setting
  INSERT INTO public.system_settings (key, value, updated_at)
  VALUES (setting_key, setting_value, now())
  ON CONFLICT (key)
  DO UPDATE SET
    value = EXCLUDED.value,
    updated_at = EXCLUDED.updated_at;
END;
$$;