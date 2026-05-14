
-- First, let's ensure we have proper user management tables
-- Check if we need to add any missing columns to user_profiles for comprehensive user management

-- Add any missing fields to user_profiles that might be needed for user creation
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS last_login timestamp with time zone,
ADD COLUMN IF NOT EXISTS join_date date DEFAULT CURRENT_DATE;

-- Create a function to handle new user creation with profile
CREATE OR REPLACE FUNCTION create_user_with_profile(
  user_email text,
  user_password text,
  user_name text,
  user_phone text DEFAULT NULL,
  user_role user_role DEFAULT 'technician',
  user_location_id uuid DEFAULT NULL,
  created_by_user_id uuid DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_user_id uuid;
  profile_result record;
BEGIN
  -- This function will be called from an edge function
  -- since we can't create auth users directly from the client
  RETURN json_build_object(
    'success', false,
    'message', 'User creation requires server-side implementation'
  );
END;
$$;

-- Ensure RLS policies allow managers and owners to create user profiles for others
CREATE POLICY IF NOT EXISTS "Managers can create user profiles" 
ON user_profiles 
FOR INSERT 
WITH CHECK (
  auth.uid() IS NOT NULL AND
  EXISTS (
    SELECT 1 FROM user_profiles up 
    WHERE up.user_id = auth.uid() 
    AND up.is_active = true 
    AND up.role IN ('owner', 'manager')
  )
);
