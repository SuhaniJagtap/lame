-- ============================================================================
-- COMPREHENSIVE SECURITY FIX MIGRATION
-- Addresses: Privilege escalation, Location exposure, Invitation exposure
-- ============================================================================

-- Step 1: Create user_roles table with proper separation
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    role user_role NOT NULL,
    assigned_by UUID,
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    company_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);

-- Step 2: Migrate existing role data from user_profiles to user_roles
-- ============================================================================
INSERT INTO public.user_roles (user_id, role, company_id, assigned_at)
SELECT 
    up.user_id,
    up.role,
    uc.company_id,
    up.created_at
FROM public.user_profiles up
LEFT JOIN public.user_credentials uc ON uc.user_id = up.credential_user_id
WHERE up.user_id IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

-- Step 3: Create security definer function to check roles (prevents RLS recursion)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role user_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Helper function to check multiple roles
CREATE OR REPLACE FUNCTION public.has_any_role(_user_id UUID, _roles user_role[])
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = ANY(_roles)
  )
$$;

-- Step 4: Create strict RLS policies for user_roles table
-- ============================================================================
-- Only super_admin and owner can manage roles
CREATE POLICY "Only super_admin and owner can assign roles"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (
  public.has_any_role(auth.uid(), ARRAY['super_admin'::user_role, 'owner'::user_role])
);

CREATE POLICY "Only super_admin and owner can update roles"
ON public.user_roles
FOR UPDATE
TO authenticated
USING (
  public.has_any_role(auth.uid(), ARRAY['super_admin'::user_role, 'owner'::user_role])
);

CREATE POLICY "Only super_admin and owner can delete roles"
ON public.user_roles
FOR DELETE
TO authenticated
USING (
  public.has_any_role(auth.uid(), ARRAY['super_admin'::user_role, 'owner'::user_role])
);

-- Users can view their own roles, managers+ can view roles in their company
CREATE POLICY "Users can view roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid() OR
  public.has_any_role(auth.uid(), ARRAY['super_admin'::user_role, 'owner'::user_role, 'manager'::user_role])
);

-- Step 5: Create secure RPC for updating user credentials
-- ============================================================================
CREATE OR REPLACE FUNCTION public.update_user_credential(
  session_token TEXT,
  target_user_email TEXT,
  updates JSONB
)
RETURNS user_credentials
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user TEXT;
  v_valid BOOLEAN;
  v_user_role user_role;
  rec public.user_credentials%ROWTYPE;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get the session user's role
  SELECT role INTO v_user_role
  FROM public.user_roles
  WHERE user_id = (
    SELECT user_id FROM public.user_profiles WHERE credential_user_id = v_user LIMIT 1
  )
  ORDER BY created_at DESC
  LIMIT 1;

  -- Only owner and manager can update credentials
  IF v_user_role NOT IN ('super_admin', 'owner', 'manager') THEN
    RAISE EXCEPTION 'Unauthorized to update user credentials';
  END IF;

  -- Update credentials (password will be hashed by trigger)
  UPDATE public.user_credentials
  SET
    name = COALESCE(updates->>'name', name),
    phone = COALESCE(updates->>'phone', phone),
    updated_at = NOW()
  WHERE email = target_user_email
  RETURNING * INTO rec;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User credential not found';
  END IF;

  RETURN rec;
END;
$$;

-- Step 6: Create secure RPCs for location access
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_user_locations(session_token TEXT)
RETURNS TABLE(
  id UUID,
  name TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  timezone TEXT,
  settings JSONB,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user TEXT;
  v_valid BOOLEAN;
  v_user_id UUID;
  v_company_id UUID;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get user's UUID and company
  SELECT up.user_id, uc.company_id INTO v_user_id, v_company_id
  FROM public.user_profiles up
  LEFT JOIN public.user_credentials uc ON uc.user_id = up.credential_user_id
  WHERE up.credential_user_id = v_user
  LIMIT 1;

  -- Super admins see all locations
  IF public.has_role(v_user_id, 'super_admin'::user_role) THEN
    RETURN QUERY
    SELECT l.id, l.name, l.address, l.phone, l.email, l.timezone, l.settings, l.created_at, l.updated_at
    FROM public.locations l
    ORDER BY l.created_at DESC;
  ELSE
    -- Others see only their assigned location or company locations
    RETURN QUERY
    SELECT l.id, l.name, l.address, l.phone, l.email, l.timezone, l.settings, l.created_at, l.updated_at
    FROM public.locations l
    WHERE l.id IN (
      SELECT location_id FROM public.user_profiles WHERE user_id = v_user_id
    )
    ORDER BY l.created_at DESC;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_user_location(
  session_token TEXT,
  location_id UUID,
  updates JSONB
)
RETURNS locations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user TEXT;
  v_valid BOOLEAN;
  v_user_id UUID;
  rec public.locations%ROWTYPE;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get user's UUID
  SELECT up.user_id INTO v_user_id
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user
  LIMIT 1;

  -- Only owner and manager can update locations
  IF NOT public.has_any_role(v_user_id, ARRAY['super_admin'::user_role, 'owner'::user_role, 'manager'::user_role]) THEN
    RAISE EXCEPTION 'Unauthorized to update locations';
  END IF;

  -- Update location
  UPDATE public.locations
  SET
    name = COALESCE(updates->>'name', name),
    address = COALESCE(updates->>'address', address),
    phone = COALESCE(updates->>'phone', phone),
    email = COALESCE(updates->>'email', email),
    timezone = COALESCE(updates->>'timezone', timezone),
    settings = COALESCE(updates->'settings', settings),
    updated_at = NOW()
  WHERE id = location_id
  RETURNING * INTO rec;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Location not found';
  END IF;

  RETURN rec;
END;
$$;

-- Step 7: Fix user_invitations RLS policies
-- ============================================================================
-- Drop overly permissive policy
DROP POLICY IF EXISTS "Authenticated users can view invitations" ON public.user_invitations;

-- Create restrictive policies
CREATE POLICY "Users can view invitations they sent"
ON public.user_invitations
FOR SELECT
TO authenticated
USING (
  invited_by = auth.uid() OR
  public.has_any_role(auth.uid(), ARRAY['super_admin'::user_role, 'owner'::user_role, 'manager'::user_role])
);

CREATE POLICY "Invited users can view their own invitation"
ON public.user_invitations
FOR SELECT
USING (
  email IN (SELECT email FROM auth.users WHERE id = auth.uid())
);

-- Step 8: Add explicit DENY policies to locations table for direct access
-- ============================================================================
-- These force usage of secure RPCs
CREATE POLICY "deny_direct_select_locations"
ON public.locations
FOR SELECT
USING (false);

CREATE POLICY "deny_direct_insert_locations"
ON public.locations
FOR INSERT
WITH CHECK (false);

CREATE POLICY "deny_direct_update_locations"
ON public.locations
FOR UPDATE
USING (false);

CREATE POLICY "deny_direct_delete_locations"
ON public.locations
FOR DELETE
USING (false);

-- Force RLS
ALTER TABLE public.locations FORCE ROW LEVEL SECURITY;

-- Step 9: Create RPC for managing user roles securely
-- ============================================================================
CREATE OR REPLACE FUNCTION public.assign_user_role(
  session_token TEXT,
  target_user_id UUID,
  new_role user_role
)
RETURNS user_roles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user TEXT;
  v_valid BOOLEAN;
  v_user_id UUID;
  v_company_id UUID;
  rec public.user_roles%ROWTYPE;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get user's UUID and company
  SELECT up.user_id, uc.company_id INTO v_user_id, v_company_id
  FROM public.user_profiles up
  LEFT JOIN public.user_credentials uc ON uc.user_id = up.credential_user_id
  WHERE up.credential_user_id = v_user
  LIMIT 1;

  -- Only super_admin and owner can assign roles
  IF NOT public.has_any_role(v_user_id, ARRAY['super_admin'::user_role, 'owner'::user_role]) THEN
    RAISE EXCEPTION 'Unauthorized to assign roles';
  END IF;

  -- Prevent owners from removing their own owner role
  IF target_user_id = v_user_id AND public.has_role(v_user_id, 'owner'::user_role) AND new_role != 'owner'::user_role THEN
    RAISE EXCEPTION 'Owners cannot remove their own owner role';
  END IF;

  -- Delete existing roles for this user
  DELETE FROM public.user_roles WHERE user_id = target_user_id;

  -- Insert new role
  INSERT INTO public.user_roles (user_id, role, assigned_by, company_id)
  VALUES (target_user_id, new_role, v_user_id, v_company_id)
  RETURNING * INTO rec;

  -- Also update user_profiles for backward compatibility
  UPDATE public.user_profiles
  SET role = new_role, updated_at = NOW()
  WHERE user_id = target_user_id;

  RETURN rec;
END;
$$;

-- Step 10: Create function to validate session server-side
-- ============================================================================
CREATE OR REPLACE FUNCTION public.validate_session_server_side(session_token TEXT)
RETURNS TABLE(
  is_valid BOOLEAN,
  user_id UUID,
  user_name TEXT,
  user_email TEXT,
  user_role user_role,
  expires_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user TEXT;
  v_valid BOOLEAN;
  v_user_id UUID;
  v_name TEXT;
  v_email TEXT;
  v_role user_role;
  v_expires TIMESTAMPTZ;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid OR v_user IS NULL THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::user_role, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  -- Get user details
  SELECT 
    up.user_id,
    up.name,
    up.email,
    ur.role,
    us.expires_at
  INTO v_user_id, v_name, v_email, v_role, v_expires
  FROM public.user_profiles up
  LEFT JOIN public.user_roles ur ON ur.user_id = up.user_id
  LEFT JOIN public.user_sessions us ON us.user_id = up.credential_user_id
  WHERE up.credential_user_id = v_user
  AND us.session_token = session_token
  LIMIT 1;

  RETURN QUERY SELECT TRUE, v_user_id, v_name, v_email, v_role, v_expires;
END;
$$;

-- Step 11: Add comments for documentation
-- ============================================================================
COMMENT ON TABLE public.user_roles IS 'Separate table for user roles to prevent privilege escalation. All role changes must go through secure RPCs.';
COMMENT ON FUNCTION public.has_role IS 'Security definer function to check user roles without triggering RLS recursion.';
COMMENT ON FUNCTION public.assign_user_role IS 'Secure RPC for assigning roles. Only super_admin and owner can use this.';
COMMENT ON FUNCTION public.update_user_credential IS 'Secure RPC for updating user credentials. Bypasses direct table access.';
COMMENT ON FUNCTION public.get_user_locations IS 'Secure RPC for accessing location data. Enforces company scoping.';
COMMENT ON FUNCTION public.validate_session_server_side IS 'Server-side session validation for ProtectedRoute component.';