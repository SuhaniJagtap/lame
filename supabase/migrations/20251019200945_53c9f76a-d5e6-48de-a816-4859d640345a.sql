-- Clean up duplicate recommendation implementations
-- Keep only the most recent implementation for each unique recommendation per company

DO $$
DECLARE
  duplicate_rec RECORD;
  ids_to_delete UUID[];
BEGIN
  -- Find and delete older duplicates, keeping only the most recent one
  FOR duplicate_rec IN 
    WITH ranked_implementations AS (
      SELECT 
        id,
        recommendation_id,
        company_id,
        ROW_NUMBER() OVER (
          PARTITION BY 
            CASE 
              -- Normalize old timestamp-based IDs to base type
              WHEN recommendation_id LIKE 'growth-idle-vehicles-%' THEN 'growth-idle-vehicles'
              WHEN recommendation_id LIKE 'growth-expansion-%' THEN 'growth-expansion'
              WHEN recommendation_id LIKE 'fuel-optimization-%' THEN 'fuel-optimization'
              WHEN recommendation_id LIKE 'maintenance-efficiency-%' THEN 'maintenance-efficiency'
              WHEN recommendation_id LIKE 'margin-optimization-%' THEN 'margin-optimization'
              WHEN recommendation_id LIKE 'vehicle-utilization-%' THEN 'vehicle-utilization'
              WHEN recommendation_id LIKE 'best-practice-data-%' THEN 'best-practice-data'
              ELSE recommendation_id
            END,
            company_id
          ORDER BY created_at DESC
        ) as rn
      FROM recommendation_implementations
    )
    SELECT id
    FROM ranked_implementations
    WHERE rn > 1
  LOOP
    DELETE FROM recommendation_implementations WHERE id = duplicate_rec.id;
  END LOOP;

  RAISE NOTICE 'Duplicate cleanup completed';
END $$;

-- Update remaining records to use normalized IDs
UPDATE recommendation_implementations
SET recommendation_id = 'growth-idle-vehicles'
WHERE recommendation_id LIKE 'growth-idle-vehicles-%';

UPDATE recommendation_implementations
SET recommendation_id = 'growth-expansion'
WHERE recommendation_id LIKE 'growth-expansion-%';

UPDATE recommendation_implementations
SET recommendation_id = 'fuel-optimization'
WHERE recommendation_id LIKE 'fuel-optimization-%';

UPDATE recommendation_implementations
SET recommendation_id = 'maintenance-efficiency'
WHERE recommendation_id LIKE 'maintenance-efficiency-%';

UPDATE recommendation_implementations
SET recommendation_id = 'margin-optimization'
WHERE recommendation_id LIKE 'margin-optimization-%';

UPDATE recommendation_implementations
SET recommendation_id = 'vehicle-utilization'
WHERE recommendation_id LIKE 'vehicle-utilization-%';

UPDATE recommendation_implementations
SET recommendation_id = 'best-practice-data'
WHERE recommendation_id LIKE 'best-practice-data-%';