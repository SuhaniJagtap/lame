
-- First, let's create a security definer function to get user role safely
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS user_role
LANGUAGE plpgsql
STABLE SECURITY DEFINER
AS $$
DECLARE
  user_role_result user_role;
BEGIN
  SELECT role INTO user_role_result
  FROM public.user_profiles 
  WHERE user_id = auth.uid() AND is_active = true
  LIMIT 1;
  
  -- Return 'technician' as default if no profile exists
  RETURN COALESCE(user_role_result, 'technician'::user_role);
END;
$$;

-- Now let's fix the RLS policies to avoid recursion
DROP POLICY IF EXISTS "Authorized users can create user profiles" ON user_profiles;
DROP POLICY IF EXISTS "Authorized users can view profiles" ON user_profiles;

-- Create new policies using the security definer function
CREATE POLICY "Users can create profiles with proper authorization" 
ON user_profiles 
FOR INSERT 
WITH CHECK (
  -- Users can create their own profile
  user_id = auth.uid() 
  OR 
  -- Owners and managers can create profiles for others
  (
    auth.uid() IS NOT NULL 
    AND public.get_current_user_role() IN ('owner', 'manager')
  )
);

CREATE POLICY "Users can view profiles with proper authorization" 
ON user_profiles 
FOR SELECT 
USING (
  -- Users can view their own profile
  user_id = auth.uid()
  OR
  -- Owners and managers can view all profiles
  (
    auth.uid() IS NOT NULL 
    AND public.get_current_user_role() IN ('owner', 'manager')
  )
);
