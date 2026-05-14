
-- 1. subscribers: restrict ALL policy to service_role
DROP POLICY IF EXISTS "Service can insert/update subscriptions" ON public.subscribers;
CREATE POLICY "Service role can manage subscriptions"
ON public.subscribers
FOR ALL
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');

-- 2. users: restrict INSERT to service_role
DROP POLICY IF EXISTS "System can insert user profiles" ON public.users;
CREATE POLICY "Service role can insert users"
ON public.users
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- 3. get_current_user_role: return NULL by default, set search_path
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS user_role
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  user_role_result user_role;
BEGIN
  SELECT role INTO user_role_result
  FROM public.user_profiles
  WHERE user_id = auth.uid() AND is_active = true
  LIMIT 1;
  RETURN user_role_result; -- NULL if no profile
END;
$function$;

-- 4. user_sessions policy: use auth.uid() instead of current_setting
DROP POLICY IF EXISTS "Users can access their own sessions" ON public.user_sessions;
CREATE POLICY "Users can access their own sessions"
ON public.user_sessions
FOR ALL
USING (user_id_uuid = auth.uid())
WITH CHECK (user_id_uuid = auth.uid());

-- 5. Remove "OR company_id IS NULL" branches from tenant-isolated tables
DO $$
DECLARE
  r record;
  new_qual text;
  new_check text;
  sql text;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname, cmd, qual, with_check, roles, permissive
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (qual LIKE '%company_id IS NULL%' OR with_check LIKE '%company_id IS NULL%')
  LOOP
    new_qual := replace(replace(coalesce(r.qual, ''),
      '((company_id = get_user_company_id()) OR (company_id IS NULL))',
      '(company_id = get_user_company_id())'),
      '(company_id = get_user_company_id()) OR (company_id IS NULL)',
      'company_id = get_user_company_id()');
    new_check := replace(replace(coalesce(r.with_check, ''),
      '((company_id = get_user_company_id()) OR (company_id IS NULL))',
      '(company_id = get_user_company_id())'),
      '(company_id = get_user_company_id()) OR (company_id IS NULL)',
      'company_id = get_user_company_id()');

    EXECUTE format('DROP POLICY %I ON public.%I', r.policyname, r.tablename);

    sql := format('CREATE POLICY %I ON public.%I AS %s FOR %s TO %s',
      r.policyname,
      r.tablename,
      CASE WHEN r.permissive = 'PERMISSIVE' THEN 'PERMISSIVE' ELSE 'RESTRICTIVE' END,
      r.cmd,
      array_to_string(r.roles, ', ')
    );
    IF r.qual IS NOT NULL THEN
      sql := sql || format(' USING (%s)', new_qual);
    END IF;
    IF r.with_check IS NOT NULL THEN
      sql := sql || format(' WITH CHECK (%s)', new_check);
    END IF;
    EXECUTE sql;
  END LOOP;
END$$;
