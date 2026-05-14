-- Helper to read the CRON_SECRET from Supabase Vault.
-- Returns NULL if the secret has not been set yet.
CREATE OR REPLACE FUNCTION public.get_cron_secret()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, vault, extensions
AS $$
  SELECT decrypted_secret
  FROM vault.decrypted_secrets
  WHERE name = 'CRON_SECRET'
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_cron_secret() FROM PUBLIC, anon, authenticated;

-- Unschedule old versions (idempotent re-runs)
DO $$
DECLARE jid bigint;
BEGIN
  FOR jid IN SELECT jobid FROM cron.job WHERE jobname IN ('nightly-recommendations-refresh','hourly-compliance-expiry-check') LOOP
    PERFORM cron.unschedule(jid);
  END LOOP;
END $$;

-- Nightly recommendations refresh: 02:15 UTC every day, fan out per active company
SELECT cron.schedule(
  'nightly-recommendations-refresh',
  '15 2 * * *',
  $cron$
  SELECT net.http_post(
    url := 'https://srkvgkxqkkbexuolysqn.supabase.co/functions/v1/generate-recommendations',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNya3Zna3hxa2tiZXh1b2x5c3FuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA2Mjg0NjgsImV4cCI6MjA2NjIwNDQ2OH0.WN2W3E9_VY3jQk69sR5GLzUTN_2PxfoJi--qdJSWdmY'
    ),
    body := jsonb_build_object(
      'cron_token', public.get_cron_secret(),
      'company_id', c.id
    )
  )
  FROM public.companies c
  WHERE c.is_active = true;
  $cron$
);

-- Hourly compliance scan: minute 5 of every hour
SELECT cron.schedule(
  'hourly-compliance-expiry-check',
  '5 * * * *',
  $cron$
  SELECT net.http_post(
    url := 'https://srkvgkxqkkbexuolysqn.supabase.co/functions/v1/compliance-expiry-check',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNya3Zna3hxa2tiZXh1b2x5c3FuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA2Mjg0NjgsImV4cCI6MjA2NjIwNDQ2OH0.WN2W3E9_VY3jQk69sR5GLzUTN_2PxfoJi--qdJSWdmY'
    ),
    body := jsonb_build_object(
      'cron_token', public.get_cron_secret()
    )
  );
  $cron$
);