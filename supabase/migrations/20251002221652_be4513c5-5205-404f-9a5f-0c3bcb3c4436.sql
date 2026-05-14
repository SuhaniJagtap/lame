-- Drop all existing fuel entry functions to avoid conflicts
DROP FUNCTION IF EXISTS public.get_fuel_entries(text);
DROP FUNCTION IF EXISTS public.create_fuel_entry(text, jsonb);
DROP FUNCTION IF EXISTS public.update_fuel_entry(text, uuid, jsonb);
DROP FUNCTION IF EXISTS public.delete_fuel_entry(text, uuid);

-- Create helper function for session and company validation
CREATE OR REPLACE FUNCTION public.get_session_user_and_company(p_session_token text)
RETURNS TABLE(credential_user_id text, company_id uuid, role user_role, is_valid boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(p_session_token) AS t;

  IF NOT v_valid THEN
    RETURN QUERY SELECT NULL::text, NULL::uuid, NULL::user_role, false;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT up.credential_user_id, up.company_id, up.role, true
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user
  ORDER BY up.created_at DESC
  LIMIT 1;
END;
$$;

-- Create company-scoped get_fuel_entries
CREATE FUNCTION public.get_fuel_entries(session_token text)
RETURNS TABLE(
  id uuid, vehicle_id text, dispatch_id uuid, 
  fuel_quantity_liters numeric, fuel_price_per_liter numeric, 
  total_fuel_cost numeric, fueling_date timestamptz, 
  odometer_reading numeric, notes text, 
  created_at timestamptz, updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_user text; v_company uuid; v_role user_role; v_valid boolean;
BEGIN
  SELECT credential_user_id, company_id, role, is_valid 
  INTO v_user, v_company, v_role, v_valid
  FROM public.get_session_user_and_company(session_token);
  
  IF NOT v_valid THEN 
    RAISE EXCEPTION 'Invalid or expired session token'; 
  END IF;

  IF v_role = 'super_admin' OR v_company IS NULL THEN
    RETURN QUERY 
    SELECT fe.id, fe.vehicle_id, fe.dispatch_id, fe.fuel_quantity_liters,
           fe.fuel_price_per_liter, fe.total_fuel_cost, fe.fueling_date,
           (fe.odometer_reading)::numeric, fe.notes, fe.created_at, fe.updated_at
    FROM public.fuel_entries fe
    ORDER BY fe.created_at DESC;
  ELSE
    RETURN QUERY 
    SELECT fe.id, fe.vehicle_id, fe.dispatch_id, fe.fuel_quantity_liters,
           fe.fuel_price_per_liter, fe.total_fuel_cost, fe.fueling_date,
           (fe.odometer_reading)::numeric, fe.notes, fe.created_at, fe.updated_at
    FROM public.fuel_entries fe
    WHERE fe.company_id = v_company OR fe.company_id IS NULL
    ORDER BY fe.created_at DESC;
  END IF;
END;
$$;

-- Create company-scoped create_fuel_entry
CREATE FUNCTION public.create_fuel_entry(session_token text, input_data jsonb)
RETURNS fuel_entries
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_user text; v_company uuid; v_role user_role; v_valid boolean;
  rec public.fuel_entries%ROWTYPE;
BEGIN
  SELECT credential_user_id, company_id, role, is_valid 
  INTO v_user, v_company, v_role, v_valid
  FROM public.get_session_user_and_company(session_token);
  
  IF NOT v_valid THEN 
    RAISE EXCEPTION 'Invalid or expired session token'; 
  END IF;

  INSERT INTO public.fuel_entries (
    vehicle_id, dispatch_id, fuel_quantity_liters, fuel_price_per_liter,
    fueling_date, odometer_reading, notes, company_id
  ) VALUES (
    input_data->>'vehicle_id',
    NULLIF(input_data->>'dispatch_id','')::uuid,
    COALESCE((input_data->>'fuel_quantity_liters')::numeric, 0),
    COALESCE((input_data->>'fuel_price_per_liter')::numeric, 0),
    COALESCE((input_data->>'fueling_date')::timestamptz, now()),
    NULLIF(input_data->>'odometer_reading','')::numeric,
    NULLIF(input_data->>'notes',''),
    v_company
  ) RETURNING * INTO rec;

  RETURN rec;
END;
$$;

-- Create company-scoped update_fuel_entry
CREATE FUNCTION public.update_fuel_entry(session_token text, entry_id uuid, updated_data jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_user text; v_company uuid; v_role user_role; v_valid boolean;
BEGIN
  SELECT credential_user_id, company_id, role, is_valid 
  INTO v_user, v_company, v_role, v_valid
  FROM public.get_session_user_and_company(session_token);
  
  IF NOT v_valid THEN 
    RAISE EXCEPTION 'Invalid or expired session token'; 
  END IF;

  UPDATE public.fuel_entries fe
  SET
    vehicle_id = COALESCE(updated_data->>'vehicle_id', fe.vehicle_id),
    dispatch_id = CASE WHEN updated_data ? 'dispatch_id' 
                  THEN NULLIF(updated_data->>'dispatch_id','')::uuid 
                  ELSE fe.dispatch_id END,
    fuel_quantity_liters = COALESCE((updated_data->>'fuel_quantity_liters')::numeric, fe.fuel_quantity_liters),
    fuel_price_per_liter = COALESCE((updated_data->>'fuel_price_per_liter')::numeric, fe.fuel_price_per_liter),
    fueling_date = COALESCE((updated_data->>'fueling_date')::timestamptz, fe.fueling_date),
    odometer_reading = CASE WHEN updated_data ? 'odometer_reading' 
                       THEN NULLIF(updated_data->>'odometer_reading','')::numeric 
                       ELSE fe.odometer_reading END,
    notes = CASE WHEN updated_data ? 'notes' 
            THEN NULLIF(updated_data->>'notes','') 
            ELSE fe.notes END,
    updated_at = now()
  WHERE fe.id = entry_id 
    AND (v_role = 'super_admin' OR fe.company_id IS NULL OR fe.company_id = v_company);

  IF NOT FOUND THEN 
    RAISE EXCEPTION 'Fuel entry not found or not permitted'; 
  END IF;
END;
$$;

-- Create company-scoped delete_fuel_entry
CREATE FUNCTION public.delete_fuel_entry(session_token text, entry_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_user text; v_company uuid; v_role user_role; v_valid boolean;
BEGIN
  SELECT credential_user_id, company_id, role, is_valid 
  INTO v_user, v_company, v_role, v_valid
  FROM public.get_session_user_and_company(session_token);
  
  IF NOT v_valid THEN 
    RAISE EXCEPTION 'Invalid or expired session token'; 
  END IF;

  DELETE FROM public.fuel_entries fe
  WHERE fe.id = entry_id 
    AND (v_role = 'super_admin' OR fe.company_id IS NULL OR fe.company_id = v_company);

  IF NOT FOUND THEN 
    RAISE EXCEPTION 'Fuel entry not found or not permitted'; 
  END IF;
END;
$$;