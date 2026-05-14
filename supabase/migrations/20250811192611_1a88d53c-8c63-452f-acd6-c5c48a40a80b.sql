-- Fix security vulnerability: Restrict access to vehicles table
-- Remove overly permissive policies and implement proper access control

-- Drop existing overly permissive policies
DROP POLICY IF EXISTS "Authorized users can view vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Authorized users can insert vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Authorized users can update vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Authorized users can delete vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Authorized users can view drivers" ON public.drivers;
DROP POLICY IF EXISTS "Authorized users can insert drivers" ON public.drivers;
DROP POLICY IF EXISTS "Authorized users can update drivers" ON public.drivers;
DROP POLICY IF EXISTS "Authorized users can delete drivers" ON public.drivers;

-- Create proper RLS policies for vehicles table
-- Only authenticated users with proper authorization can access vehicle data
CREATE POLICY "Authorized users can view vehicles" 
  ON public.vehicles 
  FOR SELECT 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
    )
  );

CREATE POLICY "Authorized users can insert vehicles" 
  ON public.vehicles 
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

CREATE POLICY "Authorized users can update vehicles" 
  ON public.vehicles 
  FOR UPDATE 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
      AND up.role IN ('owner', 'manager', 'technician')
    )
  );

CREATE POLICY "Authorized users can delete vehicles" 
  ON public.vehicles 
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

-- Create proper RLS policies for drivers table
CREATE POLICY "Authorized users can view drivers" 
  ON public.drivers 
  FOR SELECT 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
    )
  );

CREATE POLICY "Authorized users can insert drivers" 
  ON public.drivers 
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

CREATE POLICY "Authorized users can update drivers" 
  ON public.drivers 
  FOR UPDATE 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
      AND up.role IN ('owner', 'manager', 'technician')
    )
  );

CREATE POLICY "Authorized users can delete drivers" 
  ON public.drivers 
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