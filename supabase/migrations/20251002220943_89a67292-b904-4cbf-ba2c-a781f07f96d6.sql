-- Drop existing fuel entry functions if they exist
DROP FUNCTION IF EXISTS public.get_fuel_entries(text);
DROP FUNCTION IF EXISTS public.create_fuel_entry(text, jsonb);
DROP FUNCTION IF EXISTS public.update_fuel_entry(text, uuid, jsonb);
DROP FUNCTION IF EXISTS public.delete_fuel_entry(text, uuid);

-- Create RPC function to get fuel entries with company filtering
CREATE OR REPLACE FUNCTION public.get_fuel_entries(session_token TEXT)
RETURNS SETOF public.fuel_entries
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
  v_company_id UUID;
BEGIN
  -- Validate session and get user_id
  SELECT user_id INTO v_user_id
  FROM public.user_sessions
  WHERE token = session_token
  AND expires_at > NOW();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired session';
  END IF;

  -- Get company_id for the user
  SELECT company_id INTO v_company_id
  FROM public.user_profiles
  WHERE id = v_user_id;

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'User not associated with any company';
  END IF;

  -- Return fuel entries for the user's company
  RETURN QUERY
  SELECT *
  FROM public.fuel_entries
  WHERE company_id = v_company_id OR company_id IS NULL
  ORDER BY fueling_date DESC;
END;
$$;

-- Create RPC function to create fuel entry
CREATE OR REPLACE FUNCTION public.create_fuel_entry(
  session_token TEXT,
  input_data JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
  v_company_id UUID;
  v_fuel_entry_id UUID;
  v_total_cost NUMERIC;
BEGIN
  -- Validate session and get user_id
  SELECT user_id INTO v_user_id
  FROM public.user_sessions
  WHERE token = session_token
  AND expires_at > NOW();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired session';
  END IF;

  -- Get company_id for the user
  SELECT company_id INTO v_company_id
  FROM public.user_profiles
  WHERE id = v_user_id;

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'User not associated with any company';
  END IF;

  -- Calculate total cost
  v_total_cost := (input_data->>'fuel_quantity_liters')::NUMERIC * (input_data->>'fuel_price_per_liter')::NUMERIC;

  -- Insert fuel entry
  INSERT INTO public.fuel_entries (
    vehicle_id,
    dispatch_id,
    fuel_quantity_liters,
    fuel_price_per_liter,
    total_fuel_cost,
    fueling_date,
    odometer_reading,
    notes,
    company_id
  ) VALUES (
    input_data->>'vehicle_id',
    (input_data->>'dispatch_id')::UUID,
    (input_data->>'fuel_quantity_liters')::NUMERIC,
    (input_data->>'fuel_price_per_liter')::NUMERIC,
    v_total_cost,
    (input_data->>'fueling_date')::TIMESTAMP WITH TIME ZONE,
    (input_data->>'odometer_reading')::INTEGER,
    input_data->>'notes',
    v_company_id
  )
  RETURNING id INTO v_fuel_entry_id;

  RETURN v_fuel_entry_id;
END;
$$;

-- Create RPC function to update fuel entry
CREATE OR REPLACE FUNCTION public.update_fuel_entry(
  session_token TEXT,
  entry_id UUID,
  updated_data JSONB
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
  v_company_id UUID;
  v_total_cost NUMERIC;
BEGIN
  -- Validate session and get user_id
  SELECT user_id INTO v_user_id
  FROM public.user_sessions
  WHERE token = session_token
  AND expires_at > NOW();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired session';
  END IF;

  -- Get company_id for the user
  SELECT company_id INTO v_company_id
  FROM public.user_profiles
  WHERE id = v_user_id;

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'User not associated with any company';
  END IF;

  -- Calculate new total cost if quantity or price changed
  IF updated_data ? 'fuel_quantity_liters' OR updated_data ? 'fuel_price_per_liter' THEN
    SELECT 
      COALESCE((updated_data->>'fuel_quantity_liters')::NUMERIC, fuel_quantity_liters) * 
      COALESCE((updated_data->>'fuel_price_per_liter')::NUMERIC, fuel_price_per_liter)
    INTO v_total_cost
    FROM public.fuel_entries
    WHERE id = entry_id AND company_id = v_company_id;
  END IF;

  -- Update fuel entry (only if it belongs to user's company)
  UPDATE public.fuel_entries
  SET
    vehicle_id = COALESCE(updated_data->>'vehicle_id', vehicle_id),
    dispatch_id = COALESCE((updated_data->>'dispatch_id')::UUID, dispatch_id),
    fuel_quantity_liters = COALESCE((updated_data->>'fuel_quantity_liters')::NUMERIC, fuel_quantity_liters),
    fuel_price_per_liter = COALESCE((updated_data->>'fuel_price_per_liter')::NUMERIC, fuel_price_per_liter),
    total_fuel_cost = COALESCE(v_total_cost, total_fuel_cost),
    fueling_date = COALESCE((updated_data->>'fueling_date')::TIMESTAMP WITH TIME ZONE, fueling_date),
    odometer_reading = COALESCE((updated_data->>'odometer_reading')::INTEGER, odometer_reading),
    notes = COALESCE(updated_data->>'notes', notes),
    updated_at = NOW()
  WHERE id = entry_id AND company_id = v_company_id;

  RETURN FOUND;
END;
$$;

-- Create RPC function to delete fuel entry
CREATE OR REPLACE FUNCTION public.delete_fuel_entry(
  session_token TEXT,
  entry_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
  v_company_id UUID;
BEGIN
  -- Validate session and get user_id
  SELECT user_id INTO v_user_id
  FROM public.user_sessions
  WHERE token = session_token
  AND expires_at > NOW();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired session';
  END IF;

  -- Get company_id for the user
  SELECT company_id INTO v_company_id
  FROM public.user_profiles
  WHERE id = v_user_id;

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'User not associated with any company';
  END IF;

  -- Delete fuel entry (only if it belongs to user's company)
  DELETE FROM public.fuel_entries
  WHERE id = entry_id AND company_id = v_company_id;

  RETURN FOUND;
END;
$$;