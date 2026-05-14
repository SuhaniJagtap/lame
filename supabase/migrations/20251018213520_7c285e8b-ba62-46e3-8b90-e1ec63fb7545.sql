-- Increase precision for monetary and score fields to prevent numeric overflow
-- This migration widens columns that previously used NUMERIC(5,2)

-- 1) Safely alter columns on recommendation_implementations
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'recommendation_implementations' 
      AND column_name = 'expected_impact_amount'
  ) THEN
    ALTER TABLE public.recommendation_implementations
      ALTER COLUMN expected_impact_amount TYPE NUMERIC(14,2);
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'recommendation_implementations' 
      AND column_name = 'actual_impact_amount'
  ) THEN
    ALTER TABLE public.recommendation_implementations
      ALTER COLUMN actual_impact_amount TYPE NUMERIC(14,2);
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'recommendation_implementations' 
      AND column_name = 'priority_score'
  ) THEN
    ALTER TABLE public.recommendation_implementations
      ALTER COLUMN priority_score TYPE NUMERIC(14,2);
  END IF;
END $$;

-- 2) Add helpful comments for future maintainers
COMMENT ON COLUMN public.recommendation_implementations.expected_impact_amount IS 'Monetary impact amount; widened to NUMERIC(14,2) to support large values (e.g., 595000.00)';
COMMENT ON COLUMN public.recommendation_implementations.actual_impact_amount IS 'Actual monetary impact; NUMERIC(14,2)';
COMMENT ON COLUMN public.recommendation_implementations.priority_score IS 'Priority score; NUMERIC(14,2) to support large composite priority values.';