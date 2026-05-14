-- Fix recursive trigger causing stack depth error when creating dispatches
-- 1) Ensure unique indexes exist (idempotent)
CREATE UNIQUE INDEX IF NOT EXISTS idx_trip_costs_dispatch_id_unique ON public.trip_costs (dispatch_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_trip_analysis_dispatch_id_unique ON public.trip_analysis (dispatch_id);

-- 2) Drop and recreate profitability trigger on dispatch_logs to avoid recursion
DROP TRIGGER IF EXISTS dispatch_logs_calculate_profitability_trg ON public.dispatch_logs;

-- Recreate with precise column filter so updates to other columns (e.g., total_cost, profit_margin) do NOT retrigger
CREATE TRIGGER dispatch_logs_calculate_profitability_trg
AFTER INSERT OR UPDATE OF selling_price, distance_km, duration_hours
ON public.dispatch_logs
FOR EACH ROW
EXECUTE FUNCTION public.trigger_calculate_profitability();

-- 3) Strengthen the trigger function with a safety guard (idempotent replace)
CREATE OR REPLACE FUNCTION public.trigger_calculate_profitability()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  -- Only calculate if we have the necessary data
  IF NEW.selling_price IS NULL OR NEW.distance_km IS NULL THEN
    RETURN NEW;
  END IF;

  -- On UPDATE, skip when tracked columns didn't effectively change
  IF TG_OP = 'UPDATE' THEN
    IF COALESCE(NEW.selling_price, 0) = COALESCE(OLD.selling_price, 0)
       AND COALESCE(NEW.distance_km, 0) = COALESCE(OLD.distance_km, 0)
       AND COALESCE(NEW.duration_hours, 0) = COALESCE(OLD.duration_hours, 0) THEN
      RETURN NEW;
    END IF;
  END IF;

  PERFORM public.calculate_trip_profitability(NEW.id);
  RETURN NEW;
END;
$$;