CREATE OR REPLACE FUNCTION public.get_maintenance_records(session_token text)
RETURNS TABLE(
  id uuid,
  vehicle_id text,
  maintenance_type text,
  maintenance_date timestamptz,
  cost numeric,
  description text,
  downtime_hours numeric,
  odometer_reading integer,
  next_due_date date,
  service_provider text,
  parts_replaced text[],
  labor_cost numeric,
  parts_cost numeric,
  performed_by uuid,
  company_id uuid,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user TEXT;
  v_company UUID;
  v_valid BOOLEAN;
BEGIN
  SELECT t.user_id, t.company_id, t.is_valid
  INTO v_user, v_company, v_valid
  FROM public.validate_session_token(session_token) AS t;

  IF COALESCE(v_valid, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  IF v_company IS NULL THEN
    RETURN QUERY
    SELECT
      mr.id, mr.vehicle_id::text, mr.maintenance_type, mr.maintenance_date,
      mr.cost, mr.description, mr.downtime_hours, mr.odometer_reading,
      mr.next_due_date, mr.service_provider, mr.parts_replaced,
      mr.labor_cost, mr.parts_cost, mr.performed_by, mr.company_id,
      mr.created_at, mr.updated_at
    FROM public.maintenance_records mr
    ORDER BY mr.maintenance_date DESC;
  ELSE
    RETURN QUERY
    SELECT
      mr.id, mr.vehicle_id::text, mr.maintenance_type, mr.maintenance_date,
      mr.cost, mr.description, mr.downtime_hours, mr.odometer_reading,
      mr.next_due_date, mr.service_provider, mr.parts_replaced,
      mr.labor_cost, mr.parts_cost, mr.performed_by, mr.company_id,
      mr.created_at, mr.updated_at
    FROM public.maintenance_records mr
    WHERE mr.company_id = v_company OR mr.company_id IS NULL
    ORDER BY mr.maintenance_date DESC;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_trip_costs(session_token text)
RETURNS TABLE(
  id uuid,
  dispatch_id uuid,
  material_cost numeric,
  fuel_cost numeric,
  driver_wage numeric,
  loading_unloading_cost numeric,
  toll_charges numeric,
  depreciation_cost numeric,
  insurance_cost numeric,
  maintenance_cost numeric,
  permit_cost numeric,
  overhead_cost numeric,
  total_direct_cost numeric,
  total_indirect_cost numeric,
  total_cost numeric,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user TEXT;
  v_company UUID;
  v_valid BOOLEAN;
BEGIN
  SELECT t.user_id, t.company_id, t.is_valid
  INTO v_user, v_company, v_valid
  FROM public.validate_session_token(session_token) AS t;

  IF COALESCE(v_valid, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  IF v_company IS NULL THEN
    RETURN QUERY
    SELECT
      tc.id, tc.dispatch_id, tc.material_cost, tc.fuel_cost, tc.driver_wage,
      tc.loading_unloading_cost, tc.toll_charges, tc.depreciation_cost,
      tc.insurance_cost, tc.maintenance_cost, tc.permit_cost, tc.overhead_cost,
      tc.total_direct_cost, tc.total_indirect_cost, tc.total_cost,
      tc.created_at, tc.updated_at
    FROM public.trip_costs tc
    ORDER BY tc.created_at DESC;
  ELSE
    RETURN QUERY
    SELECT
      tc.id, tc.dispatch_id, tc.material_cost, tc.fuel_cost, tc.driver_wage,
      tc.loading_unloading_cost, tc.toll_charges, tc.depreciation_cost,
      tc.insurance_cost, tc.maintenance_cost, tc.permit_cost, tc.overhead_cost,
      tc.total_direct_cost, tc.total_indirect_cost, tc.total_cost,
      tc.created_at, tc.updated_at
    FROM public.trip_costs tc
    WHERE tc.company_id = v_company OR tc.company_id IS NULL
    ORDER BY tc.created_at DESC;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_vehicle_operating_costs(session_token text)
RETURNS TABLE(
  id uuid,
  vehicle_id text,
  depreciation_per_km numeric,
  insurance_per_day numeric,
  maintenance_per_km numeric,
  permit_per_day numeric,
  is_active boolean,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user TEXT;
  v_company UUID;
  v_valid BOOLEAN;
BEGIN
  SELECT t.user_id, t.company_id, t.is_valid
  INTO v_user, v_company, v_valid
  FROM public.validate_session_token(session_token) AS t;

  IF COALESCE(v_valid, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  IF v_company IS NULL THEN
    RETURN QUERY
    SELECT
      voc.id, voc.vehicle_id, voc.depreciation_per_km, voc.insurance_per_day,
      voc.maintenance_per_km, voc.permit_per_day, voc.is_active,
      voc.created_at, voc.updated_at
    FROM public.vehicle_operating_costs voc
    WHERE voc.is_active = true
    ORDER BY voc.created_at DESC;
  ELSE
    RETURN QUERY
    SELECT
      voc.id, voc.vehicle_id, voc.depreciation_per_km, voc.insurance_per_day,
      voc.maintenance_per_km, voc.permit_per_day, voc.is_active,
      voc.created_at, voc.updated_at
    FROM public.vehicle_operating_costs voc
    WHERE voc.is_active = true
      AND (voc.company_id = v_company OR voc.company_id IS NULL)
    ORDER BY voc.created_at DESC;
  END IF;
END;
$$;