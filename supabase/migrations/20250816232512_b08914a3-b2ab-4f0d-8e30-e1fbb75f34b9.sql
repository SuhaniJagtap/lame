
-- Allow authorized users (with an active user_profile) to UPDATE customer_interactions
-- This mirrors the policies used for other CRM tables like support_tickets.
CREATE POLICY "Authorized users can update customer interactions"
ON public.customer_interactions
FOR UPDATE
USING (
  (auth.uid() IS NOT NULL) AND EXISTS (
    SELECT 1
    FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
      AND up.is_active = true
      AND up.role = ANY (ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  )
)
WITH CHECK (
  (auth.uid() IS NOT NULL) AND EXISTS (
    SELECT 1
    FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
      AND up.is_active = true
      AND up.role = ANY (ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  )
);
