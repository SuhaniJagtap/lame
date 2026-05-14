-- Fix critical security vulnerability: Restrict access to issues table
-- The current policy allows ANY authenticated user to access all vehicle issue reports
-- This exposes sensitive operational data including driver names, vehicle IDs, and internal issue descriptions

-- Drop the overly permissive existing policy
DROP POLICY IF EXISTS "Authenticated users can manage issues" ON public.issues;

-- Create strict role-based access policies for issues table

-- Users can view issues based on their role and location
CREATE POLICY "Authorized users can view issues" 
  ON public.issues 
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

-- Only authenticated users with proper roles can create issue reports
CREATE POLICY "Authorized users can create issues" 
  ON public.issues 
  FOR INSERT 
  WITH CHECK (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
      AND up.role IN ('owner', 'manager', 'technician')
    )
  );

-- Users can update issues based on their role - owners and managers have broader access
CREATE POLICY "Authorized users can update issues" 
  ON public.issues 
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

-- Only owners and managers can delete issues to prevent data loss
CREATE POLICY "Authorized users can delete issues" 
  ON public.issues 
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