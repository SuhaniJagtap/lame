-- Update create_fuel_entry to respect generated total_fuel_cost and use validate_session_token
CREATE OR REPLACE FUNCTION public.create_fuel_entry(session_token text, input_data jsonb)
RETURNS fuel_entries
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_user text;
  v_valid boolean;
  rec public.fuel_entries%ROWTYPE;
  v_qty numeric;
  v_price numeric;
  v_dispatch uuid;
  v_fueling timestamptz;
  v_odo numeric;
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
  v_dispatch := NULLIF(input_data->>'dispatch_id','')::uuid;
  v_fueling := COALESCE((input_data->>'fueling_date')::timestamptz, now());
  v_odo := NULLIF(input_data->>'odometer_reading','')::numeric;

  INSERT INTO public.fuel_entries (
    vehicle_id,
    dispatch_id,
    fuel_quantity_liters,
    fuel_price_per_liter,
    fueling_date,
    odometer_reading,
    notes
  ) VALUES (
    input_data->>'vehicle_id',
    v_dispatch,
    v_qty,
    v_price,
    v_fueling,
    v_odo,
    NULLIF(input_data->>'notes','')
  )
  RETURNING * INTO rec;

  RETURN rec;
END;
$function$;

-- Update update_fuel_entry to use validate_session_token and avoid setting generated column
CREATE OR REPLACE FUNCTION public.update_fuel_entry(session_token text, entry_id uuid, updated_data jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  -- Validate the session token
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
    RAISE EXCEPTION 'Unauthorized to update fuel entries';
  END IF;

  -- Update the fuel entry (do not touch generated total_fuel_cost)
  UPDATE public.fuel_entries fe
  SET
    vehicle_id = COALESCE(updated_data->>'vehicle_id', fe.vehicle_id),
    dispatch_id = CASE 
      WHEN updated_data ? 'dispatch_id' THEN NULLIF(updated_data->>'dispatch_id','')::uuid
      ELSE fe.dispatch_id
    END,
    fuel_quantity_liters = COALESCE((updated_data->>'fuel_quantity_liters')::numeric, fe.fuel_quantity_liters),
    fuel_price_per_liter = COALESCE((updated_data->>'fuel_price_per_liter')::numeric, fe.fuel_price_per_liter),
    fueling_date = COALESCE((updated_data->>'fueling_date')::timestamptz, fe.fueling_date),
    odometer_reading = CASE 
      WHEN updated_data ? 'odometer_reading' THEN NULLIF(updated_data->>'odometer_reading','')::numeric
      ELSE fe.odometer_reading
    END,
    notes = CASE 
      WHEN updated_data ? 'notes' THEN NULLIF(updated_data->>'notes','')
      ELSE fe.notes
    END,
    updated_at = now()
  WHERE fe.id = entry_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Fuel entry not found';
  END IF;
END;
$function$;

-- Update delete_fuel_entry to use validate_session_token
CREATE OR REPLACE FUNCTION public.delete_fuel_entry(session_token text, entry_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  -- Validate the session token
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
    RAISE EXCEPTION 'Unauthorized to delete fuel entries';
  END IF;

  DELETE FROM public.fuel_entries WHERE id = entry_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Fuel entry not found';
  END IF;
END;
$function$;