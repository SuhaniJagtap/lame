-- Fix security issues by setting search_path for the functions we just created

-- Update the calculate_trip_profitability function with proper search_path
CREATE OR REPLACE FUNCTION public.calculate_trip_profitability(p_dispatch_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_dispatch_record public.dispatch_logs%ROWTYPE;
    v_vehicle_costs public.vehicle_operating_costs%ROWTYPE;
    v_fuel_cost NUMERIC := 0;
    v_total_cost NUMERIC := 0;
    v_material_cost NUMERIC := 0;
BEGIN
    -- Get dispatch record
    SELECT * INTO v_dispatch_record FROM public.dispatch_logs WHERE id = p_dispatch_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Dispatch record not found: %', p_dispatch_id;
    END IF;
    
    -- Get vehicle operating costs
    SELECT * INTO v_vehicle_costs 
    FROM public.vehicle_operating_costs 
    WHERE vehicle_id = v_dispatch_record.vehicle AND is_active = true
    ORDER BY created_at DESC 
    LIMIT 1;
    
    -- Calculate material cost (from chemical inventory)
    SELECT COALESCE(SUM(ci.cost_per_unit * v_dispatch_record.quantity), 0) INTO v_material_cost
    FROM public.chemical_inventory ci
    WHERE ci.name = v_dispatch_record.chemical_name;
    
    -- Calculate fuel cost for this trip
    SELECT COALESCE(SUM(total_fuel_cost), 0) INTO v_fuel_cost
    FROM public.fuel_entries
    WHERE dispatch_id = p_dispatch_id;
    
    -- Insert or update trip costs
    INSERT INTO public.trip_costs (
        dispatch_id, material_cost, fuel_cost,
        depreciation_cost, insurance_cost, maintenance_cost, permit_cost
    ) VALUES (
        p_dispatch_id, 
        v_material_cost, 
        v_fuel_cost,
        COALESCE(v_vehicle_costs.depreciation_per_km * v_dispatch_record.distance_km, 0),
        COALESCE(v_vehicle_costs.insurance_per_day * (v_dispatch_record.duration_hours / 24), 0),
        COALESCE(v_vehicle_costs.maintenance_per_km * v_dispatch_record.distance_km, 0),
        COALESCE(v_vehicle_costs.permit_per_day * (v_dispatch_record.duration_hours / 24), 0)
    )
    ON CONFLICT (dispatch_id) DO UPDATE SET
        material_cost = EXCLUDED.material_cost,
        fuel_cost = EXCLUDED.fuel_cost,
        depreciation_cost = EXCLUDED.depreciation_cost,
        insurance_cost = EXCLUDED.insurance_cost,
        maintenance_cost = EXCLUDED.maintenance_cost,
        permit_cost = EXCLUDED.permit_cost,
        updated_at = now();
    
    -- Get total cost
    SELECT total_cost INTO v_total_cost FROM public.trip_costs WHERE dispatch_id = p_dispatch_id;
    
    -- Insert or update trip analysis
    INSERT INTO public.trip_analysis (
        dispatch_id, total_revenue, total_cost, distance_km, duration_hours
    ) VALUES (
        p_dispatch_id, 
        v_dispatch_record.selling_price, 
        v_total_cost,
        v_dispatch_record.distance_km,
        v_dispatch_record.duration_hours
    )
    ON CONFLICT (dispatch_id) DO UPDATE SET
        total_revenue = EXCLUDED.total_revenue,
        total_cost = EXCLUDED.total_cost,
        distance_km = EXCLUDED.distance_km,
        duration_hours = EXCLUDED.duration_hours,
        updated_at = now();
    
    -- Update dispatch_logs with calculated values
    UPDATE public.dispatch_logs SET
        total_cost = v_total_cost,
        profit_margin = CASE 
            WHEN selling_price > 0 THEN ((selling_price - v_total_cost) / selling_price * 100)
            ELSE 0
        END,
        is_profitable = selling_price > v_total_cost,
        updated_at = now()
    WHERE id = p_dispatch_id;
    
END;
$$;

-- Update the trigger function with proper search_path
CREATE OR REPLACE FUNCTION public.trigger_calculate_profitability()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    -- Only calculate if we have the necessary data
    IF NEW.selling_price IS NOT NULL AND NEW.distance_km IS NOT NULL THEN
        PERFORM public.calculate_trip_profitability(NEW.id);
    END IF;
    RETURN NEW;
END;
$$;