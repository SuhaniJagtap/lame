-- Create RPC to securely create dispatch logs using custom session token
CREATE OR REPLACE FUNCTION public.create_dispatch_log(session_token text, input_data jsonb)
RETURNS dispatch_logs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user text;
  v_valid boolean;
  rec public.dispatch_logs%ROWTYPE;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Authorization: owners/managers/technicians can create dispatch logs
  IF NOT EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.credential_user_id = v_user
      AND up.is_active = true
      AND up.role = ANY (ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  ) THEN
    RAISE EXCEPTION 'Unauthorized to create dispatch logs';
  END IF;

  INSERT INTO public.dispatch_logs (
    batch_number,
    chemical_name,
    quantity,
    unit,
    dispatch_time,
    eta,
    vehicle,
    driver,
    destination,
    customer,
    status,
    selling_price,
    distance_km,
    duration_hours,
    driver_wage,
    loading_unloading_cost,
    toll_charges
  ) VALUES (
    input_data->>'batch_number',
    input_data->>'chemical_name',
    COALESCE(NULLIF(input_data->>'quantity','')::numeric, 0),
    input_data->>'unit',
    COALESCE((input_data->>'dispatch_time')::timestamptz, now()),
    (input_data->>'eta')::timestamptz,
    input_data->>'vehicle',
    input_data->>'driver',
    input_data->>'destination',
    input_data->>'customer',
    COALESCE(NULLIF(input_data->>'status',''), 'Pending'),
    NULLIF(input_data->>'selling_price','')::numeric,
    NULLIF(input_data->>'distance_km','')::numeric,
    NULLIF(input_data->>'duration_hours','')::numeric,
    NULLIF(input_data->>'driver_wage','')::numeric,
    NULLIF(input_data->>'loading_unloading_cost','')::numeric,
    NULLIF(input_data->>'toll_charges','')::numeric
  )
  RETURNING * INTO rec;

  RETURN rec;
END;
$$;

-- Ensure trigger exists to calculate profitability on insert/update
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'calculate_profitability_on_dispatch'
  ) THEN
    CREATE TRIGGER calculate_profitability_on_dispatch
    AFTER INSERT OR UPDATE OF selling_price, distance_km, duration_hours
    ON public.dispatch_logs
    FOR EACH ROW
    EXECUTE FUNCTION public.trigger_calculate_profitability();
  END IF;
END$$;