
-- Update the RLS policy for drivers table to allow technicians to insert drivers
DROP POLICY IF EXISTS "Authorized users can insert drivers" ON public.drivers;

CREATE POLICY "Authorized users can insert drivers" 
ON public.drivers 
FOR INSERT 
WITH CHECK (
  (auth.uid() IS NOT NULL) AND 
  is_user_authorized(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
);
