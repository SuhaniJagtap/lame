-- Revert: make company_id NOT NULL again
-- First clean up any existing NULL company_id rows (super admin sessions)
-- We'll keep them but need a different approach

-- Step 1: Add back NOT NULL but with a validation trigger instead
-- First, let's make it nullable at column level but enforce via trigger
ALTER TABLE public.user_sessions ALTER COLUMN company_id DROP NOT NULL;

-- Step 2: Create a validation trigger that only rejects NULL company_id for non-super-admin users
CREATE OR REPLACE FUNCTION public.validate_session_company_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Allow NULL company_id only for system admins (super admins)
  IF NEW.company_id IS NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.system_admins sa
      WHERE sa.id = NEW.user_id_uuid
        AND sa.is_active = true
        AND sa.deleted_at IS NULL
    ) THEN
      RAISE EXCEPTION 'null value in column "company_id" violates not-null constraint for non-super-admin users';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_session_company_id ON public.user_sessions;
CREATE TRIGGER trg_validate_session_company_id
  BEFORE INSERT OR UPDATE ON public.user_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_session_company_id();