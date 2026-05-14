-- Phase 1: Database Fixes & Data Seeding for Trip Analysis

-- 1. Create sample vehicle operating costs for all existing vehicles
INSERT INTO vehicle_operating_costs (vehicle_id, depreciation_per_km, insurance_per_day, maintenance_per_km, permit_per_day, is_active)
SELECT 
    v.vehicle_id,
    CASE 
        WHEN v.year < 2020 THEN 3.50  -- Older vehicles: higher depreciation
        WHEN v.year >= 2020 THEN 2.50 -- Newer vehicles: lower depreciation
        ELSE 3.00 -- Default
    END as depreciation_per_km,
    CASE 
        WHEN v.capacity_kg > 5000 THEN 200.00  -- Heavy vehicles: higher insurance
        WHEN v.capacity_kg <= 5000 THEN 150.00 -- Light vehicles: lower insurance
        ELSE 175.00 -- Default
    END as insurance_per_day,
    CASE 
        WHEN v.year < 2018 THEN 2.00  -- Older vehicles: higher maintenance
        WHEN v.year >= 2020 THEN 1.20 -- Newer vehicles: lower maintenance
        ELSE 1.50 -- Default
    END as maintenance_per_km,
    CASE 
        WHEN v.fuel_type = 'Diesel' THEN 75.00  -- Diesel: higher permit costs
        WHEN v.fuel_type = 'Petrol' THEN 50.00  -- Petrol: lower permit costs
        ELSE 60.00 -- Default
    END as permit_per_day
FROM vehicles v
WHERE NOT EXISTS (
    SELECT 1 FROM vehicle_operating_costs voc 
    WHERE voc.vehicle_id = v.vehicle_id AND voc.is_active = true
);

-- 2. Update existing dispatch logs with better default values where missing
UPDATE dispatch_logs 
SET 
    selling_price = COALESCE(NULLIF(selling_price, 0), quantity * 150.00), -- Default ₹150 per unit if missing
    distance_km = COALESCE(NULLIF(distance_km, 0), 85.0), -- Default 85km if missing
    duration_hours = COALESCE(NULLIF(duration_hours, 0), 6.5), -- Default 6.5 hours if missing
    driver_wage = COALESCE(NULLIF(driver_wage, 0), 500.00), -- Default ₹500 if missing
    loading_unloading_cost = COALESCE(NULLIF(loading_unloading_cost, 0), 200.00), -- Default ₹200 if missing
    toll_charges = COALESCE(NULLIF(toll_charges, 0), 150.00) -- Default ₹150 if missing
WHERE selling_price = 0 OR distance_km = 0 OR duration_hours = 0 
   OR driver_wage = 0 OR loading_unloading_cost = 0 OR toll_charges = 0;

-- 3. Try to intelligently link existing fuel entries to dispatches
-- Link fuel entries to dispatches based on vehicle and date proximity
WITH fuel_dispatch_matches AS (
    SELECT DISTINCT
        fe.id as fuel_entry_id,
        dl.id as dispatch_id,
        ABS(EXTRACT(EPOCH FROM (fe.fueling_date - dl.dispatch_time))) as time_diff_seconds
    FROM fuel_entries fe
    JOIN dispatch_logs dl ON dl.vehicle = fe.vehicle_id
    WHERE fe.dispatch_id IS NULL
    AND ABS(EXTRACT(EPOCH FROM (fe.fueling_date - dl.dispatch_time))) <= 86400 -- Within 24 hours
),
ranked_matches AS (
    SELECT 
        fuel_entry_id,
        dispatch_id,
        ROW_NUMBER() OVER (PARTITION BY fuel_entry_id ORDER BY time_diff_seconds) as rn
    FROM fuel_dispatch_matches
)
UPDATE fuel_entries 
SET dispatch_id = rm.dispatch_id
FROM ranked_matches rm 
WHERE fuel_entries.id = rm.fuel_entry_id 
AND rm.rn = 1;

-- 4. Create enhanced calculate_trip_profitability function with better defaults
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

-- 5. Recalculate profitability for all existing dispatches
DO $$
DECLARE
    dispatch_record RECORD;
BEGIN
    FOR dispatch_record IN SELECT id FROM dispatch_logs LOOP
        PERFORM public.calculate_trip_profitability(dispatch_record.id);
    END LOOP;
END $$;

-- 6. Add missing columns to trip_costs if they don't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trip_costs' AND column_name = 'driver_wage') THEN
        ALTER TABLE trip_costs ADD COLUMN driver_wage NUMERIC DEFAULT 0.00;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trip_costs' AND column_name = 'loading_unloading_cost') THEN
        ALTER TABLE trip_costs ADD COLUMN loading_unloading_cost NUMERIC DEFAULT 0.00;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trip_costs' AND column_name = 'toll_charges') THEN
        ALTER TABLE trip_costs ADD COLUMN toll_charges NUMERIC DEFAULT 0.00;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trip_costs' AND column_name = 'overhead_cost') THEN
        ALTER TABLE trip_costs ADD COLUMN overhead_cost NUMERIC DEFAULT 0.00;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trip_costs' AND column_name = 'total_direct_cost') THEN
        ALTER TABLE trip_costs ADD COLUMN total_direct_cost NUMERIC DEFAULT 0.00;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trip_costs' AND column_name = 'total_indirect_cost') THEN
        ALTER TABLE trip_costs ADD COLUMN total_indirect_cost NUMERIC DEFAULT 0.00;
    END IF;
END $$;