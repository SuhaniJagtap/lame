-- Phase 1: Database Fixes & Data Seeding for Trip Analysis (Fixed)

-- 1. Create sample vehicle operating costs for all existing vehicles (with correct column count)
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
    END as permit_per_day,
    true as is_active  -- Add the missing is_active column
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

-- 4. Add missing columns to trip_costs if they don't exist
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