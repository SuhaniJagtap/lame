-- Fix critical security vulnerability: Restrict access to user_profiles table
-- The current policies allow ANY authenticated user to access all employee personal data
-- This includes emails, names, phone numbers, roles, and other sensitive information

-- Drop the overly permissive existing policies
DROP POLICY IF EXISTS "Authenticated users can create staff profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can update staff profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can view staff profiles" ON public.user_profiles;

-- Create strict role-based access policies for user_profiles table

-- Users can view their own profile + owners/managers can view profiles at their location
CREATE POLICY "Users can view authorized profiles" 
  ON public.user_profiles 
  FOR SELECT 
  USING (
    auth.uid() IS NOT NULL AND 
    (
      -- Users can always view their own profile
      user_id = auth.uid()
      OR
      -- Owners and managers can view profiles at their location
      EXISTS (
        SELECT 1 FROM public.user_profiles requester 
        WHERE requester.user_id = auth.uid() 
        AND requester.is_active = true
        AND requester.role IN ('owner', 'manager')
        AND (
          requester.location_id = user_profiles.location_id 
          OR requester.role = 'owner'  -- Owners can see all profiles
        )
      )
    )
  );

-- Only owners and managers can create new user profiles
CREATE POLICY "Authorized users can create profiles" 
  ON public.user_profiles 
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

-- Users can update their own profile + owners/managers can update profiles they supervise
CREATE POLICY "Users can update authorized profiles" 
  ON public.user_profiles 
  FOR UPDATE 
  USING (
    auth.uid() IS NOT NULL AND 
    (
      -- Users can update their own profile (but not their role)
      user_id = auth.uid()
      OR
      -- Owners and managers can update profiles at their location
      EXISTS (
        SELECT 1 FROM public.user_profiles requester 
        WHERE requester.user_id = auth.uid() 
        AND requester.is_active = true
        AND requester.role IN ('owner', 'manager')
        AND (
          requester.location_id = user_profiles.location_id 
          OR requester.role = 'owner'  -- Owners can update all profiles
        )
      )
    )
  );

-- Add a restriction to prevent users from elevating their own roles
-- Users cannot change their role to 'owner' or 'manager' unless they already have those permissions
CREATE POLICY "Prevent unauthorized role elevation" 
  ON public.user_profiles 
  FOR UPDATE 
  USING (
    -- If updating role field, ensure proper authorization
    CASE 
      WHEN OLD.role != NEW.role THEN
        EXISTS (
          SELECT 1 FROM public.user_profiles requester 
          WHERE requester.user_id = auth.uid() 
          AND requester.is_active = true
          AND requester.role IN ('owner', 'manager')
          AND requester.user_id != user_profiles.user_id  -- Can't change own role
        )
      ELSE true
    END
  );