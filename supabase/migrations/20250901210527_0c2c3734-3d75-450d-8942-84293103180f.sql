-- Trip Profitability Analysis System

-- Vehicle Operating Costs table
CREATE TABLE public.vehicle_operating_costs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id TEXT NOT NULL,
    depreciation_per_km NUMERIC(10,2) DEFAULT 0.00,
    insurance_per_day NUMERIC(10,2) DEFAULT 0.00,
    maintenance_per_km NUMERIC(10,2) DEFAULT 0.00,
    permit_per_day NUMERIC(10,2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Fuel Entries table
CREATE TABLE public.fuel_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id TEXT NOT NULL,
    dispatch_id UUID NULL,
    fuel_quantity_liters NUMERIC(10,2) NOT NULL,
    fuel_price_per_liter NUMERIC(10,2) NOT NULL,
    total_fuel_cost NUMERIC(10,2) GENERATED ALWAYS AS (fuel_quantity_liters * fuel_price_per_liter) STORED,
    fueling_date TIMESTAMPTZ DEFAULT now(),
    odometer_reading INTEGER NULL,
    notes TEXT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Trip Costs table
CREATE TABLE public.trip_costs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dispatch_id UUID NOT NULL,
    
    -- Direct costs
    material_cost NUMERIC(10,2) DEFAULT 0.00,
    fuel_cost NUMERIC(10,2) DEFAULT 0.00,
    driver_wage NUMERIC(10,2) DEFAULT 0.00,
    loading_unloading_cost NUMERIC(10,2) DEFAULT 0.00,
    toll_charges NUMERIC(10,2) DEFAULT 0.00,
    
    -- Indirect costs
    depreciation_cost NUMERIC(10,2) DEFAULT 0.00,
    insurance_cost NUMERIC(10,2) DEFAULT 0.00,
    maintenance_cost NUMERIC(10,2) DEFAULT 0.00,
    permit_cost NUMERIC(10,2) DEFAULT 0.00,
    overhead_cost NUMERIC(10,2) DEFAULT 0.00,
    
    -- Calculated fields
    total_direct_cost NUMERIC(10,2) GENERATED ALWAYS AS (
        material_cost + fuel_cost + driver_wage + loading_unloading_cost + toll_charges
    ) STORED,
    total_indirect_cost NUMERIC(10,2) GENERATED ALWAYS AS (
        depreciation_cost + insurance_cost + maintenance_cost + permit_cost + overhead_cost
    ) STORED,
    total_cost NUMERIC(10,2) GENERATED ALWAYS AS (
        material_cost + fuel_cost + driver_wage + loading_unloading_cost + toll_charges + 
        depreciation_cost + insurance_cost + maintenance_cost + permit_cost + overhead_cost
    ) STORED,
    
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Trip Analysis table
CREATE TABLE public.trip_analysis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dispatch_id UUID NOT NULL,
    
    -- Revenue
    selling_price NUMERIC(10,2) DEFAULT 0.00,
    
    -- Distance and time
    distance_km NUMERIC(8,2) DEFAULT 0.00,
    duration_hours NUMERIC(6,2) DEFAULT 0.00,
    
    -- Profitability calculations
    total_revenue NUMERIC(10,2) DEFAULT 0.00,
    total_cost NUMERIC(10,2) DEFAULT 0.00,
    gross_profit NUMERIC(10,2) GENERATED ALWAYS AS (total_revenue - total_cost) STORED,
    profit_margin NUMERIC(5,2) GENERATED ALWAYS AS (
        CASE 
            WHEN total_revenue > 0 THEN ((total_revenue - total_cost) / total_revenue * 100)
            ELSE 0
        END
    ) STORED,
    cost_per_km NUMERIC(8,2) GENERATED ALWAYS AS (
        CASE 
            WHEN distance_km > 0 THEN (total_cost / distance_km)
            ELSE 0
        END
    ) STORED,
    revenue_per_km NUMERIC(8,2) GENERATED ALWAYS AS (
        CASE 
            WHEN distance_km > 0 THEN (total_revenue / distance_km)
            ELSE 0
        END
    ) STORED,
    
    -- Status
    is_profitable BOOLEAN GENERATED ALWAYS AS (total_revenue > total_cost) STORED,
    analysis_status TEXT DEFAULT 'pending',
    
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Add new columns to dispatch_logs for enhanced tracking
ALTER TABLE public.dispatch_logs ADD COLUMN IF NOT EXISTS selling_price NUMERIC(10,2) DEFAULT 0.00;
ALTER TABLE public.dispatch_logs ADD COLUMN IF NOT EXISTS distance_km NUMERIC(8,2) DEFAULT 0.00;
ALTER TABLE public.dispatch_logs ADD COLUMN IF NOT EXISTS duration_hours NUMERIC(6,2) DEFAULT 0.00;
ALTER TABLE public.dispatch_logs ADD COLUMN IF NOT EXISTS profit_margin NUMERIC(5,2) DEFAULT 0.00;
ALTER TABLE public.dispatch_logs ADD COLUMN IF NOT EXISTS total_cost NUMERIC(10,2) DEFAULT 0.00;
ALTER TABLE public.dispatch_logs ADD COLUMN IF NOT EXISTS is_profitable BOOLEAN DEFAULT NULL;

-- Create indexes for better performance
CREATE INDEX idx_vehicle_operating_costs_vehicle_id ON public.vehicle_operating_costs(vehicle_id);
CREATE INDEX idx_fuel_entries_vehicle_id ON public.fuel_entries(vehicle_id);
CREATE INDEX idx_fuel_entries_dispatch_id ON public.fuel_entries(dispatch_id);
CREATE INDEX idx_trip_costs_dispatch_id ON public.trip_costs(dispatch_id);
CREATE INDEX idx_trip_analysis_dispatch_id ON public.trip_analysis(dispatch_id);

-- Enable RLS on new tables
ALTER TABLE public.vehicle_operating_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fuel_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_analysis ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Authorized users can manage vehicle costs" ON public.vehicle_operating_costs
    FOR ALL USING (
        auth.uid() IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.user_id = auth.uid() 
            AND up.is_active = true 
            AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
        )
    );

CREATE POLICY "Authorized users can manage fuel entries" ON public.fuel_entries
    FOR ALL USING (
        auth.uid() IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.user_id = auth.uid() 
            AND up.is_active = true 
            AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
        )
    );

CREATE POLICY "Authorized users can manage trip costs" ON public.trip_costs
    FOR ALL USING (
        auth.uid() IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.user_id = auth.uid() 
            AND up.is_active = true 
            AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
        )
    );

CREATE POLICY "Authorized users can view trip analysis" ON public.trip_analysis
    FOR ALL USING (
        auth.uid() IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.user_id = auth.uid() 
            AND up.is_active = true 
            AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
        )
    );

-- Function to calculate trip profitability
CREATE OR REPLACE FUNCTION public.calculate_trip_profitability(p_dispatch_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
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

-- Trigger to auto-calculate profitability when dispatch is updated
CREATE OR REPLACE FUNCTION public.trigger_calculate_profitability()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    -- Only calculate if we have the necessary data
    IF NEW.selling_price IS NOT NULL AND NEW.distance_km IS NOT NULL THEN
        PERFORM public.calculate_trip_profitability(NEW.id);
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER update_dispatch_profitability
    AFTER INSERT OR UPDATE ON public.dispatch_logs
    FOR EACH ROW
    EXECUTE FUNCTION public.trigger_calculate_profitability();

-- Add update triggers for timestamps
CREATE TRIGGER update_vehicle_operating_costs_updated_at
    BEFORE UPDATE ON public.vehicle_operating_costs
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_fuel_entries_updated_at
    BEFORE UPDATE ON public.fuel_entries
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_trip_costs_updated_at
    BEFORE UPDATE ON public.trip_costs
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_trip_analysis_updated_at
    BEFORE UPDATE ON public.trip_analysis
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();