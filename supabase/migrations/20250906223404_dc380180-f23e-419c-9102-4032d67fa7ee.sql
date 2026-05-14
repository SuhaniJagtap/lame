-- Add unique indexes needed for ON CONFLICT (dispatch_id) upserts
CREATE UNIQUE INDEX IF NOT EXISTS idx_trip_costs_dispatch_id_unique ON public.trip_costs (dispatch_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_trip_analysis_dispatch_id_unique ON public.trip_analysis (dispatch_id);

-- Ensure trigger exists to auto-calculate profitability after dispatch insert/update
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'dispatch_logs_calculate_profitability_trg'
  ) THEN
    CREATE TRIGGER dispatch_logs_calculate_profitability_trg
    AFTER INSERT OR UPDATE OF selling_price, distance_km, duration_hours
    ON public.dispatch_logs
    FOR EACH ROW
    EXECUTE FUNCTION public.trigger_calculate_profitability();
  END IF;
END $$;