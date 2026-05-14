-- Fix critical security vulnerability: Restrict access to drivers table
-- The current policies allow ANY authenticated user to access sensitive driver personal data
-- This includes emails, phone numbers, license numbers, and emergency contact details

-- Drop the overly permissive existing policies
DROP POLICY IF EXISTS "Authenticated users can manage drivers" ON public.drivers;
DROP POLICY IF EXISTS "Authorized users can view drivers" ON public.drivers;
DROP POLICY IF EXISTS "Authorized users can insert drivers" ON public.drivers;
DROP POLICY IF EXISTS "Authorized users can update drivers" ON public.drivers;
DROP POLICY IF EXISTS "Authorized users can delete drivers" ON public.drivers;

-- Create strict role-based access policies for drivers table
-- Only users with proper roles and active status can view driver data
CREATE POLICY "Authorized users can view drivers" 
  ON public.drivers 
  FOR SELECT 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
      AND up.role IN ('owner', 'manager', 'technician')
    )
  );

-- Only owners and managers can create new drivers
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

-- Only owners, managers, and technicians can update driver information
-- Technicians might need to update driver status or location during operations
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

-- Only owners and managers can delete drivers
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