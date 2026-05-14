
-- Remove the problematic policy that creates circular dependency
DROP POLICY IF EXISTS "Owners and managers can create profiles" ON public.user_profiles;

-- Add a new policy that allows authenticated users to create their own profile
CREATE POLICY "Users can create their own profile" 
ON public.user_profiles 
FOR INSERT 
TO authenticated 
WITH CHECK (user_id = auth.uid());

-- Update the get_current_user_role function to handle missing profiles gracefully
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
