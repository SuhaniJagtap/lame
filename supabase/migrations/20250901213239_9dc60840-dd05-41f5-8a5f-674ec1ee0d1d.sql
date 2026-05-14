-- Fix RLS policies for fuel_entries table
-- Drop existing policies if any
DROP POLICY IF EXISTS "Authorized users can manage fuel entries" ON public.fuel_entries;

-- Enable RLS on fuel_entries table
ALTER TABLE public.fuel_entries ENABLE ROW LEVEL SECURITY;

-- Create comprehensive RLS policy for fuel_entries
CREATE POLICY "Authorized users can manage fuel entries" 
ON public.fuel_entries 
FOR ALL 
USING (
  auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
    AND up.is_active = true
    AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  )
)
WITH CHECK (
  auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
    AND up.is_active = true
    AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  )
);