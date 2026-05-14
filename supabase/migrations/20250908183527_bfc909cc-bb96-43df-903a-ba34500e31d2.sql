-- Phase 2: Enhanced Calculation Function and Data Processing

-- Create enhanced calculate_trip_profitability function with better defaults
CREATE OR REPLACE FUNCTION public.calculate_trip_profitability(p_dispatch_id uuid)
RETURNS void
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
    v_overhead_cost NUMERIC := 0;
    v_direct_cost NUMERIC := 0;
    v_indirect_cost NUMERIC := 0;
BEGIN
    -- Get dispatch record
    SELECT * INTO v_dispatch_record FROM public.dispatch_logs WHERE id = p_dispatch_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Dispatch record not found: %', p_dispatch_id;
    END IF;
    
    -- Get vehicle operating costs with defaults if not found
    SELECT * INTO v_vehicle_costs 
    FROM public.vehicle_operating_costs 
    WHERE vehicle_id = v_dispatch_record.vehicle AND is_active = true
    ORDER BY created_at DESC 
    LIMIT 1;
    
    -- Use reasonable defaults if no vehicle costs found
    IF NOT FOUND THEN
        v_vehicle_costs.depreciation_per_km := 2.50;
        v_vehicle_costs.insurance_per_day := 150.00;
        v_vehicle_costs.maintenance_per_km := 1.50;
        v_vehicle_costs.permit_per_day := 60.00;
    END IF;
    
    -- Calculate material cost (from chemical inventory)
    SELECT COALESCE(SUM(ci.cost_per_unit * v_dispatch_record.quantity), 0) INTO v_material_cost
    FROM public.chemical_inventory ci
    WHERE ci.name = v_dispatch_record.chemical_name;
    
    -- If no material cost found, estimate based on selling price
    IF v_material_cost = 0 AND v_dispatch_record.selling_price > 0 THEN
        v_material_cost := v_dispatch_record.selling_price * 0.40; -- Assume 40% material cost
    END IF;
    
    -- Calculate fuel cost for this trip
    SELECT COALESCE(SUM(total_fuel_cost), 0) INTO v_fuel_cost
    FROM public.fuel_entries
    WHERE dispatch_id = p_dispatch_id;
    
    -- If no fuel cost found, estimate based on distance
    IF v_fuel_cost = 0 AND v_dispatch_record.distance_km > 0 THEN
        v_fuel_cost := v_dispatch_record.distance_km * 8.50; -- Assume ₹8.50 per km fuel cost
    END IF;
    
    -- Calculate overhead cost (10% of material cost)
    v_overhead_cost := v_material_cost * 0.10;
    
    -- Calculate direct costs
    v_direct_cost := v_material_cost + v_fuel_cost + 
                     COALESCE(v_dispatch_record.driver_wage, 0) +
                     COALESCE(v_dispatch_record.loading_unloading_cost, 0) +
                     COALESCE(v_dispatch_record.toll_charges, 0);
    
    -- Calculate indirect costs
    v_indirect_cost := 
        (v_vehicle_costs.depreciation_per_km * COALESCE(v_dispatch_record.distance_km, 0)) +
        (v_vehicle_costs.insurance_per_day * (COALESCE(v_dispatch_record.duration_hours, 0) / 24)) +
        (v_vehicle_costs.maintenance_per_km * COALESCE(v_dispatch_record.distance_km, 0)) +
        (v_vehicle_costs.permit_per_day * (COALESCE(v_dispatch_record.duration_hours, 0) / 24)) +
        v_overhead_cost;
    
    v_total_cost := v_direct_cost + v_indirect_cost;
    
    -- Insert or update trip costs with all components
    INSERT INTO public.trip_costs (
        dispatch_id, material_cost, fuel_cost, driver_wage, loading_unloading_cost, toll_charges,
        depreciation_cost, insurance_cost, maintenance_cost, permit_cost, overhead_cost,
        total_direct_cost, total_indirect_cost, total_cost
    ) VALUES (
        p_dispatch_id, 
        v_material_cost, 
        v_fuel_cost,
        COALESCE(v_dispatch_record.driver_wage, 0),
        COALESCE(v_dispatch_record.loading_unloading_cost, 0),
        COALESCE(v_dispatch_record.toll_charges, 0),
        v_vehicle_costs.depreciation_per_km * COALESCE(v_dispatch_record.distance_km, 0),
        v_vehicle_costs.insurance_per_day * (COALESCE(v_dispatch_record.duration_hours, 0) / 24),
        v_vehicle_costs.maintenance_per_km * COALESCE(v_dispatch_record.distance_km, 0),
        v_vehicle_costs.permit_per_day * (COALESCE(v_dispatch_record.duration_hours, 0) / 24),
        v_overhead_cost,
        v_direct_cost,
        v_indirect_cost,
        v_total_cost
    )
    ON CONFLICT (dispatch_id) DO UPDATE SET
        material_cost = EXCLUDED.material_cost,
        fuel_cost = EXCLUDED.fuel_cost,
        driver_wage = EXCLUDED.driver_wage,
        loading_unloading_cost = EXCLUDED.loading_unloading_cost,
        toll_charges = EXCLUDED.toll_charges,
        depreciation_cost = EXCLUDED.depreciation_cost,
        insurance_cost = EXCLUDED.insurance_cost,
        maintenance_cost = EXCLUDED.maintenance_cost,
        permit_cost = EXCLUDED.permit_cost,
        overhead_cost = EXCLUDED.overhead_cost,
        total_direct_cost = EXCLUDED.total_direct_cost,
        total_indirect_cost = EXCLUDED.total_indirect_cost,
        total_cost = EXCLUDED.total_cost,
        updated_at = now();
    
    -- Insert or update trip analysis with enhanced calculations
    INSERT INTO public.trip_analysis (
        dispatch_id, selling_price, total_revenue, total_cost, distance_km, duration_hours,
        gross_profit, profit_margin, cost_per_km, revenue_per_km, is_profitable, analysis_status
    ) VALUES (
        p_dispatch_id, 
        COALESCE(v_dispatch_record.selling_price, 0),
        COALESCE(v_dispatch_record.selling_price, 0),
        v_total_cost,
        COALESCE(v_dispatch_record.distance_km, 0),
        COALESCE(v_dispatch_record.duration_hours, 0),
        COALESCE(v_dispatch_record.selling_price, 0) - v_total_cost,
        CASE 
            WHEN v_dispatch_record.selling_price > 0 THEN 
                ((COALESCE(v_dispatch_record.selling_price, 0) - v_total_cost) / v_dispatch_record.selling_price * 100)
            ELSE 0
        END,
        CASE 
            WHEN v_dispatch_record.distance_km > 0 THEN (v_total_cost / v_dispatch_record.distance_km)
            ELSE 0
        END,
        CASE 
            WHEN v_dispatch_record.distance_km > 0 THEN (COALESCE(v_dispatch_record.selling_price, 0) / v_dispatch_record.distance_km)
            ELSE 0
        END,
        COALESCE(v_dispatch_record.selling_price, 0) > v_total_cost,
        'completed'
    )
    ON CONFLICT (dispatch_id) DO UPDATE SET
        selling_price = EXCLUDED.selling_price,
        total_revenue = EXCLUDED.total_revenue,
        total_cost = EXCLUDED.total_cost,
        distance_km = EXCLUDED.distance_km,
        duration_hours = EXCLUDED.duration_hours,
        gross_profit = EXCLUDED.gross_profit,
        profit_margin = EXCLUDED.profit_margin,
        cost_per_km = EXCLUDED.cost_per_km,
        revenue_per_km = EXCLUDED.revenue_per_km,
        is_profitable = EXCLUDED.is_profitable,
        analysis_status = EXCLUDED.analysis_status,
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

-- Recalculate profitability for all existing dispatches
DO $$
DECLARE
    dispatch_record RECORD;
BEGIN
    FOR dispatch_record IN SELECT id FROM dispatch_logs LOOP
        PERFORM public.calculate_trip_profitability(dispatch_record.id);
    END LOOP;
END $$;