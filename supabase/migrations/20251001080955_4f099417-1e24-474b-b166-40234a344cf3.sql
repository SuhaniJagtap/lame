-- Fix RLS policies for system_settings table to work with custom auth
DROP POLICY IF EXISTS "Super admins can view system settings" ON public.system_settings;
DROP POLICY IF EXISTS "Super admins can manage system settings" ON public.system_settings;

-- Create new policies that work with both auth.users and user_profiles
CREATE POLICY "Super admins can view system settings"
  ON public.system_settings
  FOR SELECT
  USING (
    auth.uid() IS NOT NULL AND (
      -- Check if user has super_admin role in user_profiles
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.user_id = auth.uid()
        AND user_profiles.role = 'super_admin'
        AND user_profiles.is_active = true
      )
      OR
      -- Check if user has super_admin role via credential_user_id
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.credential_user_id IN (
          SELECT user_id FROM user_sessions 
          WHERE session_token = current_setting('request.headers')::json->>'authorization'
        )
        AND user_profiles.role = 'super_admin'
        AND user_profiles.is_active = true
      )
    )
  );

CREATE POLICY "Super admins can manage system settings"
  ON public.system_settings
  FOR ALL
  USING (
    auth.uid() IS NOT NULL AND (
      -- Check if user has super_admin role in user_profiles
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.user_id = auth.uid()
        AND user_profiles.role = 'super_admin'
        AND user_profiles.is_active = true
      )
      OR
      -- Check if user has super_admin role via credential_user_id
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.credential_user_id IN (
          SELECT user_id FROM user_sessions 
          WHERE session_token = current_setting('request.headers')::json->>'authorization'
        )
        AND user_profiles.role = 'super_admin'
        AND user_profiles.is_active = true
      )
    )
  );