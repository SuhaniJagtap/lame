
-- Update vehicles RLS policies to handle users without profiles
-- by allowing technicians (default role) to insert vehicles

-- Drop existing policies first
DROP POLICY IF EXISTS "Authorized users can insert vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Authorized users can update vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Authorized users can delete vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Authorized users can view vehicles" ON public.vehicles;

-- Create new policies that work with the updated get_current_user_role function
CREATE POLICY "Authorized users can insert vehicles" 
ON public.vehicles 
FOR INSERT 
TO authenticated
WITH CHECK (
  (auth.uid() IS NOT NULL) AND 
  (get_current_user_role() = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role]))
);

CREATE POLICY "Authorized users can view vehicles" 
ON public.vehicles 
FOR SELECT 
TO authenticated
USING (
  (auth.uid() IS NOT NULL) AND 
  (get_current_user_role() = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role]))
);

CREATE POLICY "Authorized users can update vehicles" 
ON public.vehicles 
FOR UPDATE 
TO authenticated
USING (
  (auth.uid() IS NOT NULL) AND 
  (get_current_user_role() = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role]))
);

CREATE POLICY "Authorized users can delete vehicles" 
ON public.vehicles 
FOR DELETE 
TO authenticated
USING (
  (auth.uid() IS NOT NULL) AND 
  (get_current_user_role() = ANY(ARRAY['owner'::user_role, 'manager'::user_role]))
);
