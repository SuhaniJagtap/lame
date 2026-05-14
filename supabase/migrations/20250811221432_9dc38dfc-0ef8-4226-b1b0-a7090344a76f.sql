
-- Update the INSERT policy for user_profiles to allow authenticated users to create their own profile
DROP POLICY IF EXISTS "Owners and managers can create profiles" ON public.user_profiles;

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
AS $function$
DECLARE
  user_role_result user_role;
BEGIN
  -- Try to get the user's role
  SELECT role INTO user_role_result
  FROM public.user_profiles 
  WHERE user_id = auth.uid() AND is_active = true
  LIMIT 1;
  
  -- If no profile exists, return default role
  IF user_role_result IS NULL THEN
    RETURN 'technician'::user_role;
  END IF;
  
  RETURN user_role_result;
EXCEPTION
  WHEN OTHERS THEN
    -- In case of any error, return default role
    RETURN 'technician'::user_role;
END;
$function$

-- Also add a policy to allow system to insert profiles during signup
CREATE POLICY "System can create profiles during signup" 
ON public.user_profiles 
FOR INSERT 
TO authenticated 
WITH CHECK (true);
