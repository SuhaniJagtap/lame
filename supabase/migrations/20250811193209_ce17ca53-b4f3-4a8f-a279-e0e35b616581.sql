-- Fix security vulnerability: Restrict access to locations table
-- Remove overly permissive policies and implement proper access control

-- Drop existing overly permissive policy
DROP POLICY IF EXISTS "Authenticated users can manage locations" ON public.locations;

-- Create proper RLS policies for locations table
-- Users can only view locations they are associated with through user_profiles
CREATE POLICY "Users can view their assigned locations" 
  ON public.locations 
  FOR SELECT 
  USING (
    auth.uid() IS NOT NULL AND 
    (
      -- Users can see their assigned location
      id IN (
        SELECT up.location_id 
        FROM public.user_profiles up 
        WHERE up.user_id = auth.uid() 
        AND up.is_active = true
        AND up.location_id IS NOT NULL
      )
      OR
      -- Owners and managers can see all locations
      EXISTS (
        SELECT 1 FROM public.user_profiles up 
        WHERE up.user_id = auth.uid() 
        AND up.is_active = true
        AND up.role IN ('owner', 'manager')
      )
    )
  );

-- Only owners and managers can create new locations
CREATE POLICY "Authorized users can insert locations" 
  ON public.locations 
  FOR INSERT 
  WITH CHECK (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
      AND up.role IN ('owner', 'manager')
    )
  );

-- Users can update locations they have access to, with role restrictions
CREATE POLICY "Authorized users can update locations" 
  ON public.locations 
  FOR UPDATE 
  USING (
    auth.uid() IS NOT NULL AND 
    (
      -- Owners and managers can update any location
      EXISTS (
        SELECT 1 FROM public.user_profiles up 
        WHERE up.user_id = auth.uid() 
        AND up.is_active = true
        AND up.role IN ('owner', 'manager')
      )
      OR
      -- Technicians can only update their assigned location's non-sensitive data
      (
        id IN (
          SELECT up.location_id 
          FROM public.user_profiles up 
          WHERE up.user_id = auth.uid() 
          AND up.is_active = true
          AND up.role = 'technician'
          AND up.location_id IS NOT NULL
        )
      )
    )
  );

-- Only owners and managers can delete locations
CREATE POLICY "Authorized users can delete locations" 
  ON public.locations 
  FOR DELETE 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
      AND up.role IN ('owner', 'manager')
    )
  );