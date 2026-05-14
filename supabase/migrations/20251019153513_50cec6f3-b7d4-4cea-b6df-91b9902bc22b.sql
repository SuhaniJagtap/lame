-- Add unique constraint to prevent duplicate implementations of the same recommendation
ALTER TABLE public.recommendation_implementations 
ADD CONSTRAINT unique_recommendation_per_company 
UNIQUE (recommendation_id, company_id);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_recommendation_implementations_lookup 
ON public.recommendation_implementations(recommendation_id, company_id);

-- Function to clean up existing duplicates (keeps most recent)
CREATE OR REPLACE FUNCTION cleanup_duplicate_implementations()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Delete older duplicates, keeping only the most recent for each recommendation_id + company_id
  DELETE FROM public.recommendation_implementations
  WHERE id IN (
    SELECT id
    FROM (
      SELECT id,
             ROW_NUMBER() OVER (
               PARTITION BY recommendation_id, company_id 
               ORDER BY created_at DESC
             ) as rn
      FROM public.recommendation_implementations
    ) sub
    WHERE rn > 1
  );
END;
$$;

-- Run cleanup
SELECT cleanup_duplicate_implementations();