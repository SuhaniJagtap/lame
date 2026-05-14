-- Create system_settings table
CREATE TABLE IF NOT EXISTS public.system_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL,
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- Only super admins can view system settings
CREATE POLICY "Super admins can view system settings"
  ON public.system_settings
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_profiles.user_id = auth.uid()
      AND user_profiles.role = 'super_admin'
      AND user_profiles.is_active = true
    )
  );

-- Only super admins can manage system settings
CREATE POLICY "Super admins can manage system settings"
  ON public.system_settings
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_profiles.user_id = auth.uid()
      AND user_profiles.role = 'super_admin'
      AND user_profiles.is_active = true
    )
  );

-- Create trigger for updated_at
CREATE TRIGGER update_system_settings_updated_at
  BEFORE UPDATE ON public.system_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default settings
INSERT INTO public.system_settings (key, value) VALUES
  ('general', '{"systemName": "LAME System", "systemEmail": "admin@system.com", "maintenanceMode": false}'::jsonb),
  ('security', '{"allowRegistrations": true, "requireEmailVerification": false, "sessionTimeout": "24", "maxLoginAttempts": "5"}'::jsonb),
  ('database', '{"backupFrequency": "daily", "logRetention": "30", "auditLogging": true}'::jsonb),
  ('notifications', '{"emailNotifications": true, "smsNotifications": false}'::jsonb)
ON CONFLICT (key) DO NOTHING;