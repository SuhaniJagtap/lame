-- Enable RLS on vehicles table
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for vehicles table
CREATE POLICY "Authorized users can view vehicles" 
ON public.vehicles 
FOR SELECT 
USING (
  auth.uid() IS NOT NULL 
  AND EXISTS (
    SELECT 1 FROM user_profiles up
    WHERE up.user_id = auth.uid() 
    AND up.is_active = true 
    AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  )
);

CREATE POLICY "Authorized users can create vehicles" 
ON public.vehicles 
FOR INSERT 
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND EXISTS (
    SELECT 1 FROM user_profiles up
    WHERE up.user_id = auth.uid() 
    AND up.is_active = true 
    AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role])
  )
);

CREATE POLICY "Authorized users can update vehicles" 
ON public.vehicles 
FOR UPDATE 
USING (
  auth.uid() IS NOT NULL 
  AND EXISTS (
    SELECT 1 FROM user_profiles up
    WHERE up.user_id = auth.uid() 
    AND up.is_active = true 
    AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  )
);

CREATE POLICY "Managers and owners can delete vehicles" 
ON public.vehicles 
FOR DELETE 
USING (
  auth.uid() IS NOT NULL 
  AND EXISTS (
    SELECT 1 FROM user_profiles up
    WHERE up.user_id = auth.uid() 
    AND up.is_active = true 
    AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role])
  )
);