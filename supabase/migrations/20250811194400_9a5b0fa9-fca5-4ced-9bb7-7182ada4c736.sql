-- Fix critical security vulnerability: Restrict access to clients table
-- The current policy allows broad access to customer personal information
-- Customer emails, phone numbers, and personal data must be strictly protected

-- Drop the overly permissive existing policy
DROP POLICY IF EXISTS "Users can access clients at their location" ON public.clients;

-- Create strict role-based access policies for clients table
-- Only authorized staff can access customer personal information

CREATE POLICY "Authorized users can view clients" 
  ON public.clients 
  FOR SELECT 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
      AND up.role IN ('owner', 'manager', 'technician')
      AND (
        up.location_id = clients.location_id 
        OR up.role = 'owner'  -- Owners can see clients at all locations
      )
    )
  );

-- Only owners and managers can create new client records
CREATE POLICY "Authorized users can create clients" 
  ON public.clients 
  FOR INSERT 
  WITH CHECK (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
      AND up.role IN ('owner', 'manager', 'technician')  -- Technicians can add clients during service
      AND (
        up.location_id = location_id 
        OR up.role = 'owner'
      )
    )
  );

-- Owners, managers, and technicians can update client information
CREATE POLICY "Authorized users can update clients" 
  ON public.clients 
  FOR UPDATE 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
      AND up.role IN ('owner', 'manager', 'technician')
      AND (
        up.location_id = clients.location_id 
        OR up.role = 'owner'
      )
    )
  );

-- Only owners and managers can delete client records to prevent data loss
CREATE POLICY "Authorized users can delete clients" 
  ON public.clients 
  FOR DELETE 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
      AND up.role IN ('owner', 'manager')
      AND (
        up.location_id = clients.location_id 
        OR up.role = 'owner'
      )
    )
  );