
-- COMPANIES: allow members to read their own company; super/system admins to read all
DROP POLICY IF EXISTS "Users can view their own company" ON public.companies;
CREATE POLICY "Users can view their own company"
ON public.companies
FOR SELECT
USING (
  id = public.get_user_company_id()
  OR EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid()
      AND u.role IN ('system_admin','super_admin')
  )
);

-- RECOMMENDATION_HISTORY: drop the JWT-based ALL policy (broken for custom auth)
-- and the duplicate SELECT policy. Keep the strict company-scoped policies.
DROP POLICY IF EXISTS "tenant_isolation_recommendation" ON public.recommendation_history;
DROP POLICY IF EXISTS "Users can view their company recommendations" ON public.recommendation_history;
