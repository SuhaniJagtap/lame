-- Fix get_fuel_entries to cast odometer_reading to numeric to match return type
CREATE OR REPLACE FUNCTION public.get_fuel_entries(session_token text)
RETURNS TABLE(
  id uuid,
  vehicle_id text,
  dispatch_id uuid,
  fuel_quantity_liters numeric,
  fuel_price_per_liter numeric,
  total_fuel_cost numeric,
  fueling_date timestamptz,
  odometer_reading numeric,
  notes text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Basic authorization (same as insert)
  IF NOT EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.credential_user_id = v_user
      AND up.is_active = true
      AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  ) THEN
    RAISE EXCEPTION 'Unauthorized to view fuel entries';
  END IF;

  RETURN QUERY
  SELECT 
    fe.id,
    fe.vehicle_id,
    fe.dispatch_id,
    fe.fuel_quantity_liters,
    fe.fuel_price_per_liter,
    fe.total_fuel_cost,
    fe.fueling_date,
    (fe.odometer_reading)::numeric AS odometer_reading,
    fe.notes,
    fe.created_at,
    fe.updated_at
  FROM public.fuel_entries fe
  ORDER BY fe.created_at DESC;
END;
$function$;