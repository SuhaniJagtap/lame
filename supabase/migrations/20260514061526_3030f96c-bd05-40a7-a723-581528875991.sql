DO $$
DECLARE jid bigint;
BEGIN
  FOR jid IN SELECT jobid FROM cron.job WHERE jobname = 'nightly-recommendations-refresh' LOOP
    PERFORM cron.unschedule(jid);
  END LOOP;
END $$;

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
  WHERE c.status = 'active';
  $cron$
);