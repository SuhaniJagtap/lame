-- Create super admin user credentials and profile (credential-only approach)
INSERT INTO public.user_credentials (
  user_id,
  email,
  password_hash,
  name,
  phone,
  role,
  is_active,
  created_at,
  updated_at
)
SELECT 
  'superadmin',
  'admin@system.com',
  'admin123',  -- This will be hashed by the trigger
  'Super Administrator',
  '+1234567890',
  'super_admin'::user_role,
  true,
  now(),
  now()
WHERE NOT EXISTS (
  SELECT 1 FROM public.user_credentials WHERE user_id = 'superadmin'
);

-- Create corresponding user profile (using NULL for user_id since this is credential-only)
INSERT INTO public.user_profiles (
  user_id,
  email,
  name,
  phone,
  role,
  is_active,
  credential_user_id,
  created_at,
  updated_at
)
SELECT 
  NULL,  -- No auth.users reference for credential-only users
  'admin@system.com',
  'Super Administrator',
  '+1234567890',
  'super_admin'::user_role,
  true,
  'superadmin',
  now(),
  now()
WHERE NOT EXISTS (
  SELECT 1 FROM public.user_profiles WHERE credential_user_id = 'superadmin'
);