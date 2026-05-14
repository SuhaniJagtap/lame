-- Create RPCs to manage fuel entries using custom session tokens
-- These functions use SECURITY DEFINER and validate the custom session,
-- allowing clients without Supabase Auth to insert/select fuel entries safely.

-- Drop existing functions if any (to ensure idempotency)
DROP FUNCTION IF EXISTS public.create_fuel_entry(text, jsonb);
DROP FUNCTION IF EXISTS public.get_fuel_entries(text);

-- Create function to insert a fuel entry
CREATE OR REPLACE FUNCTION public.create_fuel_entry(session_token text, input_data jsonb)
RETURNS public.fuel_entries
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user text;
  v_valid boolean;
  rec public.fuel_entries%ROWTYPE;
  v_qty numeric;
  v_price numeric;
  v_total numeric;
  v_dispatch uuid;
  v_fueling timestamptz;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Authorization: owners/managers/technicians
  IF NOT EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.credential_user_id = v_user
      AND up.is_active = true
      AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  ) THEN
    RAISE EXCEPTION 'Unauthorized to add fuel entries';
  END IF;

  v_qty := COALESCE((input_data->>'fuel_quantity_liters')::numeric, 0);
  v_price := COALESCE((input_data->>'fuel_price_per_liter')::numeric, 0);
  v_total := v_qty * v_price;
  v_dispatch := NULLIF(input_data->>'dispatch_id','')::uuid;
  v_fueling := COALESCE((input_data->>'fueling_date')::timestamptz, now());

  INSERT INTO public.fuel_entries (
    vehicle_id,
    dispatch_id,
    fuel_quantity_liters,
    fuel_price_per_liter,
    total_fuel_cost,
    fueling_date,
    odometer_reading,
    notes
  ) VALUES (
    input_data->>'vehicle_id',
    v_dispatch,
    v_qty,
    v_price,
    v_total,
    v_fueling,
    NULLIF(input_data->>'odometer_reading','')::numeric,
    NULLIF(input_data->>'notes','')
  )
  RETURNING * INTO rec;

  RETURN rec;
END;
$$;

-- Create function to fetch fuel entries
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
SET search_path = public
AS $$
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
    fe.odometer_reading,
    fe.notes,
    fe.created_at,
    fe.updated_at
  FROM public.fuel_entries fe
  ORDER BY fe.created_at DESC;
END;
$$;
