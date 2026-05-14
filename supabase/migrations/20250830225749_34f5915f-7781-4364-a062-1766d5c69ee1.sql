-- Create secure RPC to update issues and avoid RLS conflicts
CREATE OR REPLACE FUNCTION public.update_issue(
  session_token text,
  issue_id uuid,
  updates jsonb
)
RETURNS public.issues
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user text;
  v_valid boolean;
  rec public.issues%ROWTYPE;
  current_status text;
  new_status_text text := updates->>'status';
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Lock and read current status
  SELECT i.status::text INTO current_status
  FROM public.issues i
  WHERE i.id = issue_id
  FOR UPDATE;

  IF current_status IS NULL THEN
    RAISE EXCEPTION 'Issue % not found', issue_id;
  END IF;

  -- Perform update. Cast to enum if present; otherwise rely on implicit cast.
  UPDATE public.issues i
  SET
    status = COALESCE(
      CASE WHEN new_status_text IS NOT NULL THEN (new_status_text)::issue_status ELSE NULL END,
      i.status
    ),
    assigned_to = COALESCE(NULLIF(updates->>'assigned_to',''), i.assigned_to),
    resolution_notes = COALESCE(updates->>'resolution_notes', i.resolution_notes),
    updated_at = now(),
    resolved_at = CASE 
      WHEN new_status_text IN ('resolved','closed') AND current_status NOT IN ('resolved','closed') THEN now()
      ELSE i.resolved_at
    END
  WHERE i.id = issue_id
  RETURNING i.* INTO rec;

  RETURN rec;
END;
$$;

-- Ensure realtime works with full row data
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'issues'
  ) THEN
    -- Table doesn't exist; skip
    RETURN;
  END IF;

  -- Set replica identity full (ignore errors if already set)
  BEGIN
    EXECUTE 'ALTER TABLE public.issues REPLICA IDENTITY FULL';
  EXCEPTION WHEN others THEN
    -- ignore
    NULL;
  END;

  -- Add to supabase_realtime publication if not already there
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'issues'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.issues';
  END IF;
END $$;