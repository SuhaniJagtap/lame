
-- Drop the existing restrictive policy for user profile creation
DROP POLICY IF EXISTS "Users can create their own profile" ON user_profiles;

-- Create a new policy that allows owners and managers to create user profiles for others
CREATE POLICY "Authorized users can create user profiles" 
ON user_profiles 
FOR INSERT 
WITH CHECK (
  -- Users can create their own profile
  user_id = auth.uid() 
  OR 
  -- Owners and managers can create profiles for others
  (
    auth.uid() IS NOT NULL 
    AND EXISTS (
      SELECT 1 FROM user_profiles creator 
      WHERE creator.user_id = auth.uid() 
      AND creator.is_active = true 
      AND creator.role IN ('owner', 'manager')
    )
  )
);

-- Also update the select policy to ensure owners and managers can see all profiles they create
DROP POLICY IF EXISTS "Owners and managers can view all profiles" ON user_profiles;

CREATE POLICY "Authorized users can view profiles" 
ON user_profiles 
FOR SELECT 
USING (
  -- Users can view their own profile
  user_id = auth.uid()
  OR
  -- Owners and managers can view all profiles
  (
    auth.uid() IS NOT NULL 
    AND EXISTS (
      SELECT 1 FROM user_profiles viewer 
      WHERE viewer.user_id = auth.uid() 
      AND viewer.is_active = true 
      AND viewer.role IN ('owner', 'manager')
    )
  )
);
