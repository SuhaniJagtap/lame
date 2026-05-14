-- 1. fuel_entries: drop role-only policies (company-scoped *_select/insert/update/delete remain)
DROP POLICY IF EXISTS "Company users can view fuel entries" ON public.fuel_entries;
DROP POLICY IF EXISTS "Company users can insert fuel entries" ON public.fuel_entries;
DROP POLICY IF EXISTS "Company users can update fuel entries" ON public.fuel_entries;
DROP POLICY IF EXISTS "Managers can delete fuel entries" ON public.fuel_entries;
DROP POLICY IF EXISTS "Super admins can manage all fuel entries" ON public.fuel_entries;

-- 2. trip_costs: drop role-only catch-all
DROP POLICY IF EXISTS "Authorized users can manage trip costs" ON public.trip_costs;

-- 3. vehicle_operating_costs: drop role-only catch-all
DROP POLICY IF EXISTS "Authorized users can manage vehicle costs" ON public.vehicle_operating_costs;

-- 4. trip_analysis: drop role-only policies (company-scoped trip_analysis_* remain)
DROP POLICY IF EXISTS "Company users can view trip analysis" ON public.trip_analysis;
DROP POLICY IF EXISTS "Super admins can view all trip analysis" ON public.trip_analysis;
DROP POLICY IF EXISTS "Authorized users can insert trip analysis" ON public.trip_analysis;
DROP POLICY IF EXISTS "Authorized users can update trip analysis" ON public.trip_analysis;
DROP POLICY IF EXISTS "Authorized users can delete trip analysis" ON public.trip_analysis;

-- 5. user_sessions: drop company-wide SELECT, keep self-only access
DROP POLICY IF EXISTS "user_sessions_select" ON public.user_sessions;
DROP POLICY IF EXISTS "user_sessions_update" ON public.user_sessions;
DROP POLICY IF EXISTS "user_sessions_delete" ON public.user_sessions;
-- user_sessions_insert remains; "Users can access their own sessions" already enforces user_id_uuid = auth.uid()

-- 6. user_invitations: restrict SELECT to admins only (hide invitation_token from regular company members)
DROP POLICY IF EXISTS "company users can view invitations" ON public.user_invitations;
DROP POLICY IF EXISTS "user_invitations_select" ON public.user_invitations;

CREATE POLICY "Admins can view invitations"
ON public.user_invitations
FOR SELECT
USING (
  company_id = get_user_company_id()
  AND EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
      AND up.is_active = true
      AND up.role = ANY (ARRAY['owner'::user_role, 'manager'::user_role, 'super_admin'::user_role])
  )
);

-- 7. subscription_plans: remove anonymous public read access
DROP POLICY IF EXISTS "Anyone can view active subscription plans" ON public.subscription_plans;