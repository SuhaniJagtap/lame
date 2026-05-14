-- Create RPC function to update fuel entry
CREATE OR REPLACE FUNCTION update_fuel_entry(
  session_token TEXT,
  entry_id UUID,
  updated_data JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_id UUID;
BEGIN
  -- Verify the session token
  SELECT (payload->>'sub')::UUID INTO user_id
  FROM auth.sessions 
  WHERE token = session_token
  AND expires_at > NOW();
  
  IF user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid session token';
  END IF;

  -- Update the fuel entry
  UPDATE fuel_entries
  SET
    vehicle_id = COALESCE((updated_data->>'vehicle_id')::TEXT, vehicle_id),
    dispatch_id = CASE 
      WHEN updated_data ? 'dispatch_id' THEN (updated_data->>'dispatch_id')::UUID
      ELSE dispatch_id
    END,
    fuel_quantity_liters = COALESCE((updated_data->>'fuel_quantity_liters')::DECIMAL, fuel_quantity_liters),
    fuel_price_per_liter = COALESCE((updated_data->>'fuel_price_per_liter')::DECIMAL, fuel_price_per_liter),
    total_fuel_cost = COALESCE((updated_data->>'total_fuel_cost')::DECIMAL, total_fuel_cost),
    fueling_date = COALESCE((updated_data->>'fueling_date')::TIMESTAMP WITH TIME ZONE, fueling_date),
    odometer_reading = CASE 
      WHEN updated_data ? 'odometer_reading' THEN (updated_data->>'odometer_reading')::INTEGER
      ELSE odometer_reading
    END,
    notes = CASE 
      WHEN updated_data ? 'notes' THEN (updated_data->>'notes')::TEXT
      ELSE notes
    END,
    updated_at = NOW()
  WHERE id = entry_id
  AND user_id = (SELECT (payload->>'sub')::UUID FROM auth.sessions WHERE token = session_token);
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Fuel entry not found or access denied';
  END IF;
END;
$$;

-- Create RPC function to delete fuel entry
CREATE OR REPLACE FUNCTION delete_fuel_entry(
  session_token TEXT,
  entry_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_id UUID;
BEGIN
  -- Verify the session token
  SELECT (payload->>'sub')::UUID INTO user_id
  FROM auth.sessions 
  WHERE token = session_token
  AND expires_at > NOW();
  
  IF user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid session token';
  END IF;

  -- Delete the fuel entry
  DELETE FROM fuel_entries
  WHERE id = entry_id
  AND user_id = (SELECT (payload->>'sub')::UUID FROM auth.sessions WHERE token = session_token);
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Fuel entry not found or access denied';
  END IF;
END;
$$;