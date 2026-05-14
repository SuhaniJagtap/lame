
-- Add a table to store user credentials created by admins
CREATE TABLE public.user_credentials (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE, -- Custom user ID set by admin
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  role user_role NOT NULL DEFAULT 'technician'::user_role,
  location_id UUID REFERENCES public.locations(id),
  permissions JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_credentials ENABLE ROW LEVEL SECURITY;

-- Create policies for user_credentials
CREATE POLICY "Owners and managers can manage user credentials" 
  ON public.user_credentials 
  FOR ALL 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true 
      AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role])
    )
  );

-- Create a function to create auth users from credentials
CREATE OR REPLACE FUNCTION create_auth_user_from_credentials()
RETURNS TRIGGER AS $$
DECLARE
  auth_user_id UUID;
BEGIN
  -- Create the auth user
  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    created_at,
    updated_at,
    raw_user_meta_data,
    raw_app_meta_data,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    NEW.email,
    crypt(NEW.password_hash, gen_salt('bf')),
    now(),
    now(),
    now(),
    json_build_object('name', NEW.name)::jsonb,
    '{}'::jsonb,
    '',
    '',
    '',
    ''
  ) RETURNING id INTO auth_user_id;

  -- Create corresponding user profile
  INSERT INTO user_profiles (
    user_id,
    email,
    name,
    phone,
    role,
    location_id,
    permissions,
    is_active,
    created_by
  ) VALUES (
    auth_user_id,
    NEW.email,
    NEW.name,
    NEW.phone,
    NEW.role,
    NEW.location_id,
    NEW.permissions,
    NEW.is_active,
    NEW.created_by
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically create auth users
CREATE TRIGGER create_auth_user_trigger
  AFTER INSERT ON public.user_credentials
  FOR EACH ROW
  EXECUTE FUNCTION create_auth_user_from_credentials();

-- Add trigger for updated_at
CREATE TRIGGER update_user_credentials_updated_at
  BEFORE UPDATE ON public.user_credentials
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
