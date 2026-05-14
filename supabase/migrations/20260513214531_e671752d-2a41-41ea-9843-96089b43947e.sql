
-- ============================================================
-- Tier B RPCs: SECURITY DEFINER writes scoped to session company
-- ============================================================

-- Helper macro pattern used everywhere:
--   SELECT (get_session_context(_session_token)->>'company_id')::uuid
-- Returns NULL if session invalid; we check and raise.

-- ---------- CUSTOMERS ----------
CREATE OR REPLACE FUNCTION public.create_customer(
  session_token text,
  input_data jsonb
) RETURNS SETOF public.customers
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  RETURN QUERY
  INSERT INTO public.customers (
    company_id, name, contact_person, phone, email, location, status,
    last_order_date, total_orders, revenue, rating
  ) VALUES (
    v_company,
    input_data->>'name',
    input_data->>'contact_person',
    input_data->>'phone',
    input_data->>'email',
    input_data->>'location',
    COALESCE(input_data->>'status', 'Active'),
    NULLIF(input_data->>'last_order_date','')::date,
    COALESCE((input_data->>'total_orders')::int, 0),
    COALESCE((input_data->>'revenue')::numeric, 0),
    COALESCE((input_data->>'rating')::numeric, 0)
  ) RETURNING *;
END $$;

CREATE OR REPLACE FUNCTION public.update_customer(
  session_token text,
  customer_id uuid,
  input_data jsonb
) RETURNS SETOF public.customers
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  RETURN QUERY
  UPDATE public.customers SET
    name = COALESCE(input_data->>'name', name),
    contact_person = COALESCE(input_data->>'contact_person', contact_person),
    phone = COALESCE(input_data->>'phone', phone),
    email = COALESCE(input_data->>'email', email),
    location = COALESCE(input_data->>'location', location),
    status = COALESCE(input_data->>'status', status),
    last_order_date = COALESCE(NULLIF(input_data->>'last_order_date','')::date, last_order_date),
    total_orders = COALESCE((input_data->>'total_orders')::int, total_orders),
    revenue = COALESCE((input_data->>'revenue')::numeric, revenue),
    rating = COALESCE((input_data->>'rating')::numeric, rating),
    updated_at = now()
  WHERE id = customer_id AND company_id = v_company
  RETURNING *;
END $$;

-- ---------- ORDERS (with items) ----------
CREATE OR REPLACE FUNCTION public.create_order(
  session_token text,
  input_data jsonb
) RETURNS SETOF public.orders
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
  v_order public.orders;
  v_item jsonb;
  v_customer_id uuid;
  v_total numeric;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  v_customer_id := (input_data->>'customer_id')::uuid;
  v_total := COALESCE((input_data->>'total_amount')::numeric, 0);

  INSERT INTO public.orders (
    company_id, customer_id, order_number, total_amount, priority,
    expected_delivery, notes, status
  ) VALUES (
    v_company,
    v_customer_id,
    '', -- trigger generates real number
    v_total,
    COALESCE(input_data->>'priority','Medium'),
    NULLIF(input_data->>'expected_delivery','')::date,
    input_data->>'notes',
    COALESCE(input_data->>'status','Pending')
  ) RETURNING * INTO v_order;

  -- Items
  IF jsonb_typeof(input_data->'items') = 'array' THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(input_data->'items') LOOP
      INSERT INTO public.order_items (
        company_id, order_id, item_name, quantity, unit_price, total_price
      ) VALUES (
        v_company,
        v_order.id,
        v_item->>'item_name',
        COALESCE((v_item->>'quantity')::int, 1),
        COALESCE((v_item->>'unit_price')::numeric, 0),
        COALESCE((v_item->>'total_price')::numeric, 0)
      );
    END LOOP;
  END IF;

  -- Update customer aggregates
  UPDATE public.customers
  SET last_order_date = CURRENT_DATE,
      total_orders = COALESCE(total_orders,0) + 1,
      revenue = COALESCE(revenue,0) + v_total,
      updated_at = now()
  WHERE id = v_customer_id AND company_id = v_company;

  RETURN NEXT v_order;
END $$;

CREATE OR REPLACE FUNCTION public.update_order(
  session_token text,
  order_id uuid,
  input_data jsonb
) RETURNS SETOF public.orders
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  RETURN QUERY
  UPDATE public.orders SET
    status = COALESCE(input_data->>'status', status),
    priority = COALESCE(input_data->>'priority', priority),
    notes = COALESCE(input_data->>'notes', notes),
    expected_delivery = COALESCE(NULLIF(input_data->>'expected_delivery','')::date, expected_delivery),
    total_amount = COALESCE((input_data->>'total_amount')::numeric, total_amount),
    updated_at = now()
  WHERE id = order_id AND company_id = v_company
  RETURNING *;
END $$;

-- ---------- SUPPORT TICKETS ----------
CREATE OR REPLACE FUNCTION public.create_support_ticket(
  session_token text,
  input_data jsonb
) RETURNS SETOF public.support_tickets
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  RETURN QUERY
  INSERT INTO public.support_tickets (
    company_id, ticket_number, customer_id, customer_name, subject,
    status, priority, category, assignee
  ) VALUES (
    v_company,
    '', -- trigger fills real number
    NULLIF(input_data->>'customer_id','')::uuid,
    input_data->>'customer_name',
    input_data->>'subject',
    COALESCE(input_data->>'status','open'),
    COALESCE(input_data->>'priority','medium'),
    COALESCE(input_data->>'category','general'),
    input_data->>'assignee'
  ) RETURNING *;
END $$;

CREATE OR REPLACE FUNCTION public.update_support_ticket(
  session_token text,
  ticket_id uuid,
  input_data jsonb
) RETURNS SETOF public.support_tickets
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  RETURN QUERY
  UPDATE public.support_tickets SET
    customer_name = COALESCE(input_data->>'customer_name', customer_name),
    subject = COALESCE(input_data->>'subject', subject),
    status = COALESCE(input_data->>'status', status),
    priority = COALESCE(input_data->>'priority', priority),
    category = COALESCE(input_data->>'category', category),
    assignee = COALESCE(input_data->>'assignee', assignee),
    updated_at = now()
  WHERE id = ticket_id AND company_id = v_company
  RETURNING *;
END $$;

-- ---------- CUSTOMER INTERACTIONS ----------
CREATE OR REPLACE FUNCTION public.create_customer_interaction(
  session_token text,
  input_data jsonb
) RETURNS SETOF public.customer_interactions
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  RETURN QUERY
  INSERT INTO public.customer_interactions (
    company_id, customer_id, customer_name, interaction_type, subject,
    notes, duration_minutes, assignee
  ) VALUES (
    v_company,
    NULLIF(input_data->>'customer_id','')::uuid,
    input_data->>'customer_name',
    input_data->>'interaction_type',
    input_data->>'subject',
    input_data->>'notes',
    NULLIF(input_data->>'duration_minutes','')::int,
    input_data->>'assignee'
  ) RETURNING *;
END $$;

CREATE OR REPLACE FUNCTION public.update_customer_interaction(
  session_token text,
  interaction_id uuid,
  input_data jsonb
) RETURNS SETOF public.customer_interactions
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  RETURN QUERY
  UPDATE public.customer_interactions SET
    customer_name = COALESCE(input_data->>'customer_name', customer_name),
    interaction_type = COALESCE(input_data->>'interaction_type', interaction_type),
    subject = COALESCE(input_data->>'subject', subject),
    notes = COALESCE(input_data->>'notes', notes),
    duration_minutes = COALESCE(NULLIF(input_data->>'duration_minutes','')::int, duration_minutes),
    assignee = COALESCE(input_data->>'assignee', assignee)
  WHERE id = interaction_id AND company_id = v_company
  RETURNING *;
END $$;

CREATE OR REPLACE FUNCTION public.get_customer_interactions_by_customer(
  session_token text,
  p_customer_id uuid
) RETURNS SETOF public.customer_interactions
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE
  v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  RETURN QUERY
  SELECT * FROM public.customer_interactions
  WHERE company_id = v_company AND customer_id = p_customer_id
  ORDER BY created_at DESC;
END $$;

-- ---------- CHEMICAL INVENTORY ----------
CREATE OR REPLACE FUNCTION public.create_chemical_inventory(
  session_token text,
  input_data jsonb
) RETURNS SETOF public.chemical_inventory
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  RETURN QUERY
  INSERT INTO public.chemical_inventory (
    company_id, name, chemical_formula, batch_number, quantity, unit, location,
    expiry_date, hazard_class, temperature, supplier, min_threshold,
    cost_per_unit, status
  ) VALUES (
    v_company,
    input_data->>'name',
    input_data->>'chemical_formula',
    input_data->>'batch_number',
    COALESCE((input_data->>'quantity')::numeric, 0),
    COALESCE(input_data->>'unit','Liters'),
    input_data->>'location',
    NULLIF(input_data->>'expiry_date','')::date,
    input_data->>'hazard_class',
    input_data->>'temperature',
    input_data->>'supplier',
    COALESCE((input_data->>'min_threshold')::numeric, 0),
    COALESCE((input_data->>'cost_per_unit')::numeric, 0),
    COALESCE(input_data->>'status','In Stock')
  ) RETURNING *;
END $$;

CREATE OR REPLACE FUNCTION public.update_chemical_inventory(
  session_token text,
  inventory_id uuid,
  input_data jsonb
) RETURNS SETOF public.chemical_inventory
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  RETURN QUERY
  UPDATE public.chemical_inventory SET
    name = COALESCE(input_data->>'name', name),
    chemical_formula = COALESCE(input_data->>'chemical_formula', chemical_formula),
    batch_number = COALESCE(input_data->>'batch_number', batch_number),
    quantity = COALESCE((input_data->>'quantity')::numeric, quantity),
    unit = COALESCE(input_data->>'unit', unit),
    location = COALESCE(input_data->>'location', location),
    expiry_date = COALESCE(NULLIF(input_data->>'expiry_date','')::date, expiry_date),
    hazard_class = COALESCE(input_data->>'hazard_class', hazard_class),
    temperature = COALESCE(input_data->>'temperature', temperature),
    supplier = COALESCE(input_data->>'supplier', supplier),
    min_threshold = COALESCE((input_data->>'min_threshold')::numeric, min_threshold),
    cost_per_unit = COALESCE((input_data->>'cost_per_unit')::numeric, cost_per_unit),
    status = COALESCE(input_data->>'status', status),
    updated_at = now()
  WHERE id = inventory_id AND company_id = v_company
  RETURNING *;
END $$;

CREATE OR REPLACE FUNCTION public.delete_chemical_inventory(
  session_token text,
  inventory_id uuid
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
  v_count int;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  DELETE FROM public.chemical_inventory
  WHERE id = inventory_id AND company_id = v_company;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count > 0;
END $$;

-- ---------- VEHICLE OPERATING COSTS (UPSERT) ----------
CREATE OR REPLACE FUNCTION public.upsert_vehicle_operating_costs(
  session_token text,
  p_vehicle_id text,
  input_data jsonb
) RETURNS SETOF public.vehicle_operating_costs
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  RETURN QUERY
  INSERT INTO public.vehicle_operating_costs (
    company_id, vehicle_id, depreciation_per_km, insurance_per_day,
    maintenance_per_km, permit_per_day, is_active
  ) VALUES (
    v_company,
    p_vehicle_id,
    NULLIF(input_data->>'depreciation_per_km','')::numeric,
    NULLIF(input_data->>'insurance_per_day','')::numeric,
    NULLIF(input_data->>'maintenance_per_km','')::numeric,
    NULLIF(input_data->>'permit_per_day','')::numeric,
    COALESCE((input_data->>'is_active')::boolean, true)
  )
  ON CONFLICT (vehicle_id) DO UPDATE SET
    depreciation_per_km = COALESCE(EXCLUDED.depreciation_per_km, public.vehicle_operating_costs.depreciation_per_km),
    insurance_per_day   = COALESCE(EXCLUDED.insurance_per_day,   public.vehicle_operating_costs.insurance_per_day),
    maintenance_per_km  = COALESCE(EXCLUDED.maintenance_per_km,  public.vehicle_operating_costs.maintenance_per_km),
    permit_per_day      = COALESCE(EXCLUDED.permit_per_day,      public.vehicle_operating_costs.permit_per_day),
    is_active           = EXCLUDED.is_active,
    updated_at          = now()
  WHERE public.vehicle_operating_costs.company_id = v_company
  RETURNING *;
END $$;

-- Ensure unique index for ON CONFLICT (no-op if already exists)
CREATE UNIQUE INDEX IF NOT EXISTS vehicle_operating_costs_vehicle_id_unique
  ON public.vehicle_operating_costs (vehicle_id);

-- ---------- DRIVERS ----------
CREATE OR REPLACE FUNCTION public.create_driver(
  session_token text,
  input_data jsonb
) RETURNS SETOF public.drivers
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  RETURN QUERY
  INSERT INTO public.drivers (
    company_id, first_name, last_name, email, phone, employee_id,
    license_number, license_expiry_date, hire_date, status,
    emergency_contact_name, emergency_contact_phone
  ) VALUES (
    v_company,
    input_data->>'first_name',
    input_data->>'last_name',
    input_data->>'email',
    input_data->>'phone',
    input_data->>'employee_id',
    input_data->>'license_number',
    NULLIF(input_data->>'license_expiry_date','')::date,
    NULLIF(input_data->>'hire_date','')::date,
    COALESCE(input_data->>'status','active'),
    input_data->>'emergency_contact_name',
    input_data->>'emergency_contact_phone'
  ) RETURNING *;
END $$;

CREATE OR REPLACE FUNCTION public.update_driver(
  session_token text,
  driver_id uuid,
  input_data jsonb
) RETURNS SETOF public.drivers
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  RETURN QUERY
  UPDATE public.drivers SET
    first_name = COALESCE(input_data->>'first_name', first_name),
    last_name = COALESCE(input_data->>'last_name', last_name),
    email = COALESCE(input_data->>'email', email),
    phone = COALESCE(input_data->>'phone', phone),
    employee_id = COALESCE(input_data->>'employee_id', employee_id),
    license_number = COALESCE(input_data->>'license_number', license_number),
    license_expiry_date = COALESCE(NULLIF(input_data->>'license_expiry_date','')::date, license_expiry_date),
    hire_date = COALESCE(NULLIF(input_data->>'hire_date','')::date, hire_date),
    status = COALESCE(input_data->>'status', status),
    emergency_contact_name = COALESCE(input_data->>'emergency_contact_name', emergency_contact_name),
    emergency_contact_phone = COALESCE(input_data->>'emergency_contact_phone', emergency_contact_phone),
    updated_at = now()
  WHERE id = driver_id AND company_id = v_company
  RETURNING *;
END $$;

CREATE OR REPLACE FUNCTION public.delete_driver(
  session_token text,
  driver_id uuid
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
  v_count int;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  DELETE FROM public.drivers WHERE id = driver_id AND company_id = v_company;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count > 0;
END $$;

-- ---------- VEHICLES ----------
CREATE OR REPLACE FUNCTION public.create_vehicle(
  session_token text,
  input_data jsonb
) RETURNS SETOF public.vehicles
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  RETURN QUERY
  INSERT INTO public.vehicles (
    company_id, vehicle_id, make, model, year, license_plate, vin,
    fuel_type, capacity_kg, status, current_location, driver_id
  ) VALUES (
    v_company,
    input_data->>'vehicle_id',
    input_data->>'make',
    input_data->>'model',
    NULLIF(input_data->>'year','')::int,
    input_data->>'license_plate',
    input_data->>'vin',
    COALESCE(input_data->>'fuel_type','diesel'),
    NULLIF(input_data->>'capacity_kg','')::int,
    COALESCE(input_data->>'status','available'),
    input_data->>'current_location',
    NULLIF(input_data->>'driver_id','')::uuid
  ) RETURNING *;
END $$;

CREATE OR REPLACE FUNCTION public.delete_vehicle(
  session_token text,
  vehicle_id uuid
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_company uuid;
  v_count int;
BEGIN
  v_company := (get_session_context(session_token)->>'company_id')::uuid;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Invalid session'; END IF;

  DELETE FROM public.vehicles WHERE id = vehicle_id AND company_id = v_company;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count > 0;
END $$;
