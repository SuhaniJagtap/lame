-- Fix critical security vulnerability: Restrict access to locations table
-- The current policy allows ALL authenticated users to access sensitive business location data
-- This could allow competitors to steal business addresses, phone numbers, and emails

-- Drop the overly permissive existing policy
DROP POLICY IF EXISTS "Authenticated users can manage locations" ON public.locations;

-- Create proper role-based access policies for locations table
-- Only users associated with a location can view it
CREATE POLICY "Users can view their associated locations" 
  ON public.locations 
  FOR SELECT 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.location_id = locations.id
      AND up.is_active = true
    )
  );

-- Only owners and managers can create new locations
CREATE POLICY "Authorized users can create locations" 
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

-- Only owners and managers can update locations they're associated with
CREATE POLICY "Authorized users can update their locations" 
  ON public.locations 
  FOR UPDATE 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.location_id = locations.id
      AND up.is_active = true
      AND up.role IN ('owner', 'manager')
    )
  );

-- Only owners can delete locations
CREATE POLICY "Owners can delete locations" 
  ON public.locations 
  FOR DELETE 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.location_id = locations.id
      AND up.is_active = true
      AND up.role = 'owner'
    )
  );