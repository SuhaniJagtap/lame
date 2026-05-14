-- recommendation_history: drop overly-permissive policies
DROP POLICY IF EXISTS "System can insert recommendations" ON public.recommendation_history;
DROP POLICY IF EXISTS "System can update recommendations" ON public.recommendation_history;

-- billing_history: drop overly-permissive insert
DROP POLICY IF EXISTS "Service can insert billing records" ON public.billing_history;

-- subscription_plans: drop ALL/true policy
DROP POLICY IF EXISTS "Service can manage subscription plans" ON public.subscription_plans;

-- user_credentials: drop SELECT policy that exposed password_hash to company members.
-- The remaining deny_direct_* permissive policies (USING false) plus no other SELECT
-- policy means direct PostgREST reads return zero rows. Login flows go through
-- SECURITY DEFINER RPCs (validate_session_*, etc.) which bypass RLS intentionally.
DROP POLICY IF EXISTS user_credentials_select ON public.user_credentials;
DROP POLICY IF EXISTS user_credentials_insert ON public.user_credentials;
DROP POLICY IF EXISTS user_credentials_update ON public.user_credentials;
DROP POLICY IF EXISTS user_credentials_delete ON public.user_credentials;

-- storage: add explicit UPDATE policy for study-materials bucket (owner-scoped)
DROP POLICY IF EXISTS "Users can update their own study materials" ON storage.objects;
CREATE POLICY "Users can update their own study materials"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'study-materials' AND auth.uid()::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'study-materials' AND auth.uid()::text = (storage.foldername(name))[1]);