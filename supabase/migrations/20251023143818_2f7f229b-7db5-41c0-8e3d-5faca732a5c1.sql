-- Enable pg_cron extension for scheduled tasks
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Enable pg_net extension for HTTP requests
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA cron TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres;

-- Create a function to generate recommendations for all companies
CREATE OR REPLACE FUNCTION public.generate_weekly_recommendations()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  company_record RECORD;
  response_id bigint;
BEGIN
  -- Loop through all active companies
  FOR company_record IN 
    SELECT DISTINCT c.id as company_id
    FROM public.companies c
    WHERE c.status = 'active'
  LOOP
    -- Call edge function to generate recommendations for each company
    SELECT net.http_post(
      url := 'https://srkvgkxqkkbexuolysqn.supabase.co/functions/v1/generate-recommendations',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNya3Zna3hxa2tiZXh1b2x5c3FuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA2Mjg0NjgsImV4cCI6MjA2NjIwNDQ2OH0.WN2W3E9_VY3jQk69sR5GLzUTN_2PxfoJi--qdJSWdmY'
      ),
      body := jsonb_build_object(
        'company_id', company_record.company_id,
        'cron_token', 'CRON_SYSTEM_TOKEN_2025'
      )
    ) INTO response_id;
    
    -- Log the request
    INSERT INTO public.audit_logs (
      action_type,
      entity_type,
      entity_id,
      description,
      metadata
    ) VALUES (
      'cron_recommendation_generation',
      'system',
      company_record.company_id::text,
      'Weekly cron job triggered recommendation generation',
      jsonb_build_object('response_id', response_id)
    );
  END LOOP;
END;
$$;

-- Schedule weekly recommendation generation (every Monday at 9 AM IST = 3:30 AM UTC)
SELECT cron.schedule(
  'weekly-recommendation-generation',
  '30 3 * * 1',
  $$SELECT public.generate_weekly_recommendations();$$
);

-- Create a function to check cron job status
CREATE OR REPLACE FUNCTION public.get_cron_job_status()
RETURNS TABLE(
  jobid bigint,
  schedule text,
  command text,
  nodename text,
  nodeport integer,
  database text,
  username text,
  active boolean,
  jobname text
)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT jobid, schedule, command, nodename, nodeport, database, username, active, jobname
  FROM cron.job
  WHERE jobname = 'weekly-recommendation-generation';
$$;