-- Fix critical security vulnerability: Remove overly permissive policy on vehicles table
-- The current "Authenticated users can manage vehicles" policy has qual:true which makes it publicly accessible

-- Drop the overly permissive policy that allows unrestricted access
DROP POLICY IF EXISTS "Authenticated users can manage vehicles" ON public.vehicles;

-- The vehicles table already has proper role-based policies in place, so this removal
-- will ensure only authorized users with proper roles can access vehicle data
-- The existing policies already cover:
-- - "Authorized users can view vehicles" (with role restrictions)
-- - "Authorized users can insert vehicles" (owners/managers only) 
-- - "Authorized users can update vehicles" (owners/managers/technicians)
-- - "Authorized users can delete vehicles" (owners/managers only)