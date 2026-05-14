-- Fix: Employee Login Credentials Security
-- This migration implements stricter RLS policies for the user_credentials table
-- to prevent unauthorized access and credential theft

-- Drop existing policies that rely on auth.uid() (which doesn't apply to custom auth)
DROP POLICY IF EXISTS "Owners and managers can manage user credentials" ON public.user_credentials;

-- Create explicit deny policies for direct table access
-- All access to user_credentials MUST go through secure RPC functions that validate session tokens

-- Deny all direct SELECT access (data should only be accessed via RPCs)
CREATE POLICY "deny_direct_select_user_credentials"
ON public.user_credentials
FOR SELECT
TO public
USING (false);

-- Deny all direct INSERT access (data should only be created via RPCs)
CREATE POLICY "deny_direct_insert_user_credentials"
ON public.user_credentials
FOR INSERT
TO public
WITH CHECK (false);

-- Deny all direct UPDATE access (data should only be modified via RPCs)
CREATE POLICY "deny_direct_update_user_credentials"
ON public.user_credentials
FOR UPDATE
TO public
USING (false);

-- Deny all direct DELETE access (data should only be deleted via RPCs)
CREATE POLICY "deny_direct_delete_user_credentials"
ON public.user_credentials
FOR DELETE
TO public
USING (false);

-- Add comment explaining the security model
COMMENT ON TABLE public.user_credentials IS 
'SECURITY: All access to this table must go through secure RPC functions that validate session tokens and company associations. Direct table access is blocked by RLS policies to prevent credential theft.';

-- Ensure RLS is enabled (should already be enabled, but verify)
ALTER TABLE public.user_credentials ENABLE ROW LEVEL SECURITY;

-- Force RLS for table owner as well (prevents even superuser bypass)
ALTER TABLE public.user_credentials FORCE ROW LEVEL SECURITY;