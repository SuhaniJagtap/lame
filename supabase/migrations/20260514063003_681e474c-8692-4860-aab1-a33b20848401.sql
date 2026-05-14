-- 1. Helper that returns the session's company_id directly.
CREATE OR REPLACE FUNCTION public.get_session_company_id(p_session_token text)
RETURNS uuid
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
  v_company uuid;
BEGIN
  SELECT company_id INTO v_company
  FROM public.get_session_context(p_session_token)
  WHERE is_valid = true
  LIMIT 1;
  RETURN v_company;
END
$fn$;

REVOKE ALL ON FUNCTION public.get_session_company_id(text) FROM public;
GRANT EXECUTE ON FUNCTION public.get_session_company_id(text) TO anon, authenticated, service_role;

-- 2. Patch every function body that uses the broken expression.
DO $do$
DECLARE
  r record;
  new_def text;
BEGIN
  FOR r IN
    SELECT p.oid, pg_get_functiondef(p.oid) AS def
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind = 'f'
      AND pg_get_functiondef(p.oid) ~ 'get_session_context\([^)]*\)\s*->>\s*''company_id'''
  LOOP
    new_def := regexp_replace(
      r.def,
      '\(\s*get_session_context\(([^)]+)\)\s*->>\s*''company_id''\s*\)\s*::\s*uuid',
      'public.get_session_company_id(\1)',
      'g'
    );
    -- Also handle the unparenthesised cast form, just in case.
    new_def := regexp_replace(
      new_def,
      'get_session_context\(([^)]+)\)\s*->>\s*''company_id''',
      'public.get_session_company_id(\1)::text',
      'g'
    );
    EXECUTE new_def;
  END LOOP;
END
$do$;