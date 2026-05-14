-- =====================================================
-- PHASE 1: Maintenance Tracking Infrastructure
-- =====================================================

-- Create maintenance records table
CREATE TABLE IF NOT EXISTS public.maintenance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id TEXT NOT NULL,
  maintenance_type TEXT NOT NULL CHECK (maintenance_type IN ('preventive', 'corrective', 'emergency', 'inspection')),
  maintenance_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
  description TEXT,
  downtime_hours NUMERIC(5, 2),
  odometer_reading INTEGER,
  next_due_date DATE,
  service_provider TEXT,
  parts_replaced TEXT[],
  labor_cost NUMERIC(10, 2),
  parts_cost NUMERIC(10, 2),
  performed_by UUID REFERENCES auth.users(id),
  company_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create maintenance schedules table
CREATE TABLE IF NOT EXISTS public.maintenance_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id TEXT NOT NULL,
  maintenance_type TEXT NOT NULL,
  schedule_name TEXT NOT NULL,
  interval_type TEXT NOT NULL CHECK (interval_type IN ('days', 'kilometers', 'months')),
  interval_value INTEGER NOT NULL,
  last_performed_date DATE,
  next_due_date DATE,
  estimated_cost NUMERIC(10, 2),
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  is_active BOOLEAN DEFAULT TRUE,
  company_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create recommendation implementations tracking table
CREATE TABLE IF NOT EXISTS public.recommendation_implementations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recommendation_id TEXT NOT NULL,
  recommendation_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  expected_impact_amount NUMERIC(10, 2),
  expected_impact_percentage NUMERIC(5, 2),
  actual_impact_amount NUMERIC(10, 2),
  actual_impact_percentage NUMERIC(5, 2),
  status TEXT DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'completed', 'abandoned')),
  implementation_date DATE,
  completion_date DATE,
  assigned_to UUID REFERENCES auth.users(id),
  notes TEXT,
  confidence_score NUMERIC(3, 0),
  priority_score NUMERIC(5, 2),
  data_sources JSONB DEFAULT '[]'::jsonb,
  company_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.maintenance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendation_implementations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for maintenance_records
CREATE POLICY "Authorized users can view maintenance records"
  ON public.maintenance_records FOR SELECT
  USING (
    (auth.uid() IS NOT NULL) AND 
    ((company_id = get_user_company_id()) OR (company_id IS NULL))
  );

CREATE POLICY "Authorized users can create maintenance records"
  ON public.maintenance_records FOR INSERT
  WITH CHECK (
    (auth.uid() IS NOT NULL) AND 
    ((company_id = get_user_company_id()) OR (company_id IS NULL))
  );

CREATE POLICY "Authorized users can update maintenance records"
  ON public.maintenance_records FOR UPDATE
  USING (
    (auth.uid() IS NOT NULL) AND 
    ((company_id = get_user_company_id()) OR (company_id IS NULL))
  );

CREATE POLICY "Authorized users can delete maintenance records"
  ON public.maintenance_records FOR DELETE
  USING (
    (auth.uid() IS NOT NULL) AND 
    ((company_id = get_user_company_id()) OR (company_id IS NULL))
  );

-- RLS Policies for maintenance_schedules
CREATE POLICY "Authorized users can view maintenance schedules"
  ON public.maintenance_schedules FOR SELECT
  USING (
    (auth.uid() IS NOT NULL) AND 
    ((company_id = get_user_company_id()) OR (company_id IS NULL))
  );

CREATE POLICY "Authorized users can manage maintenance schedules"
  ON public.maintenance_schedules FOR ALL
  USING (
    (auth.uid() IS NOT NULL) AND 
    ((company_id = get_user_company_id()) OR (company_id IS NULL))
  );

-- RLS Policies for recommendation_implementations
CREATE POLICY "Authorized users can view recommendations"
  ON public.recommendation_implementations FOR SELECT
  USING (
    (auth.uid() IS NOT NULL) AND 
    ((company_id = get_user_company_id()) OR (company_id IS NULL))
  );

CREATE POLICY "Authorized users can manage recommendations"
  ON public.recommendation_implementations FOR ALL
  USING (
    (auth.uid() IS NOT NULL) AND 
    ((company_id = get_user_company_id()) OR (company_id IS NULL))
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_maintenance_records_vehicle ON public.maintenance_records(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_records_date ON public.maintenance_records(maintenance_date DESC);
CREATE INDEX IF NOT EXISTS idx_maintenance_records_type ON public.maintenance_records(maintenance_type);
CREATE INDEX IF NOT EXISTS idx_maintenance_schedules_vehicle ON public.maintenance_schedules(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_schedules_next_due ON public.maintenance_schedules(next_due_date);
CREATE INDEX IF NOT EXISTS idx_recommendation_status ON public.recommendation_implementations(status);
CREATE INDEX IF NOT EXISTS idx_recommendation_company ON public.recommendation_implementations(company_id);

-- Triggers for updated_at
CREATE TRIGGER update_maintenance_records_updated_at
  BEFORE UPDATE ON public.maintenance_records
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_maintenance_schedules_updated_at
  BEFORE UPDATE ON public.maintenance_schedules
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_recommendation_implementations_updated_at
  BEFORE UPDATE ON public.recommendation_implementations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- =====================================================
-- PHASE 2: Comprehensive Analytics RPC Functions
-- =====================================================

-- Get maintenance records (secured with session token)
CREATE OR REPLACE FUNCTION public.get_maintenance_records(session_token TEXT)
RETURNS TABLE (
  id UUID,
  vehicle_id TEXT,
  maintenance_type TEXT,
  maintenance_date TIMESTAMP WITH TIME ZONE,
  cost NUMERIC,
  description TEXT,
  downtime_hours NUMERIC,
  odometer_reading INTEGER,
  next_due_date DATE,
  service_provider TEXT,
  parts_replaced TEXT[],
  labor_cost NUMERIC,
  parts_cost NUMERIC,
  performed_by UUID,
  company_id UUID,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user TEXT;
  v_valid BOOLEAN;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Return maintenance records
  RETURN QUERY
  SELECT 
    mr.id, mr.vehicle_id, mr.maintenance_type, mr.maintenance_date,
    mr.cost, mr.description, mr.downtime_hours, mr.odometer_reading,
    mr.next_due_date, mr.service_provider, mr.parts_replaced,
    mr.labor_cost, mr.parts_cost, mr.performed_by, mr.company_id,
    mr.created_at, mr.updated_at
  FROM public.maintenance_records mr
  ORDER BY mr.maintenance_date DESC;
END;
$$;

-- Get comprehensive recommendation analytics
CREATE OR REPLACE FUNCTION public.get_recommendation_analytics(session_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user TEXT;
  v_valid BOOLEAN;
  v_user_role user_role;
  v_company_id UUID;
  v_result JSONB;
  v_fleet_metrics JSONB;
  v_cost_metrics JSONB;
  v_performance_metrics JSONB;
  v_maintenance_metrics JSONB;
  v_fuel_metrics JSONB;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get user role and company
  SELECT up.role, uc.company_id INTO v_user_role, v_company_id
  FROM public.user_profiles up
  LEFT JOIN public.user_credentials uc ON uc.user_id = up.credential_user_id
  WHERE up.credential_user_id = v_user
    AND up.is_active = true
  LIMIT 1;

  -- Fleet Utilization Metrics
  SELECT jsonb_build_object(
    'total_vehicles', COUNT(DISTINCT v.id),
    'active_vehicles', COUNT(DISTINCT CASE WHEN v.status = 'active' THEN v.id END),
    'vehicles_with_trips', COUNT(DISTINCT dl.vehicle),
    'idle_vehicles', COUNT(DISTINCT v.id) - COUNT(DISTINCT dl.vehicle),
    'utilization_rate', CASE 
      WHEN COUNT(DISTINCT v.id) > 0 
      THEN ROUND((COUNT(DISTINCT dl.vehicle)::numeric / COUNT(DISTINCT v.id)::numeric) * 100, 2)
      ELSE 0 
    END,
    'avg_trips_per_vehicle', CASE
      WHEN COUNT(DISTINCT dl.vehicle) > 0
      THEN ROUND(COUNT(dl.id)::numeric / COUNT(DISTINCT dl.vehicle)::numeric, 2)
      ELSE 0
    END
  ) INTO v_fleet_metrics
  FROM public.vehicles v
  LEFT JOIN public.dispatch_logs dl ON dl.vehicle = v.vehicle_id
  WHERE v.created_at >= NOW() - INTERVAL '30 days';

  -- Cost Breakdown Analysis
  SELECT jsonb_build_object(
    'total_maintenance_cost', COALESCE(SUM(mr.cost), 0),
    'preventive_maintenance_cost', COALESCE(SUM(CASE WHEN mr.maintenance_type = 'preventive' THEN mr.cost ELSE 0 END), 0),
    'corrective_maintenance_cost', COALESCE(SUM(CASE WHEN mr.maintenance_type = 'corrective' THEN mr.cost ELSE 0 END), 0),
    'emergency_maintenance_cost', COALESCE(SUM(CASE WHEN mr.maintenance_type = 'emergency' THEN mr.cost ELSE 0 END), 0),
    'maintenance_ratio', CASE
      WHEN SUM(mr.cost) > 0
      THEN ROUND((SUM(CASE WHEN mr.maintenance_type = 'preventive' THEN mr.cost ELSE 0 END) / SUM(mr.cost)) * 100, 2)
      ELSE 0
    END,
    'avg_downtime_hours', COALESCE(AVG(mr.downtime_hours), 0),
    'total_maintenance_events', COUNT(mr.id)
  ) INTO v_maintenance_metrics
  FROM public.maintenance_records mr
  WHERE mr.maintenance_date >= NOW() - INTERVAL '90 days';

  -- Fuel Cost Metrics
  SELECT jsonb_build_object(
    'total_fuel_entries', COUNT(fe.id),
    'total_fuel_cost', COALESCE(SUM(fe.total_fuel_cost), 0),
    'avg_fuel_price', COALESCE(AVG(fe.fuel_price_per_liter), 0),
    'fuel_price_variance', COALESCE(STDDEV(fe.fuel_price_per_liter), 0),
    'total_liters', COALESCE(SUM(fe.fuel_quantity_liters), 0),
    'data_recency_days', COALESCE(EXTRACT(DAY FROM NOW() - MAX(fe.fueling_date)), 999)
  ) INTO v_fuel_metrics
  FROM public.fuel_entries fe
  WHERE fe.fueling_date >= NOW() - INTERVAL '90 days';

  -- Performance Metrics
  SELECT jsonb_build_object(
    'total_trips', COUNT(ta.id),
    'profitable_trips', COUNT(CASE WHEN ta.is_profitable THEN 1 END),
    'total_revenue', COALESCE(SUM(ta.total_revenue), 0),
    'total_cost', COALESCE(SUM(ta.total_cost), 0),
    'total_profit', COALESCE(SUM(ta.gross_profit), 0),
    'avg_profit_margin', COALESCE(AVG(ta.profit_margin), 0),
    'margin_variance', COALESCE(STDDEV(ta.profit_margin), 0),
    'avg_revenue_per_trip', CASE 
      WHEN COUNT(ta.id) > 0 
      THEN COALESCE(SUM(ta.total_revenue) / COUNT(ta.id), 0)
      ELSE 0 
    END,
    'avg_cost_per_km', COALESCE(AVG(ta.cost_per_km), 0),
    'data_completeness', ROUND((COUNT(ta.id)::numeric / GREATEST(COUNT(ta.id), 10)::numeric) * 100, 2)
  ) INTO v_performance_metrics
  FROM public.trip_analysis ta
  WHERE ta.created_at >= NOW() - INTERVAL '90 days';

  -- Combine all metrics
  v_result := jsonb_build_object(
    'fleet_utilization', v_fleet_metrics,
    'cost_breakdown', v_maintenance_metrics,
    'fuel_metrics', v_fuel_metrics,
    'performance_metrics', v_performance_metrics,
    'generated_at', NOW(),
    'data_period', '90 days'
  );

  RETURN v_result;
END;
$$;

-- Create maintenance record (secured)
CREATE OR REPLACE FUNCTION public.create_maintenance_record(
  session_token TEXT,
  input_data JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user TEXT;
  v_valid BOOLEAN;
  v_record_id UUID;
  v_company_id UUID;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get company_id
  SELECT uc.company_id INTO v_company_id
  FROM public.user_profiles up
  LEFT JOIN public.user_credentials uc ON uc.user_id = up.credential_user_id
  WHERE up.credential_user_id = v_user
  LIMIT 1;

  -- Insert maintenance record
  INSERT INTO public.maintenance_records (
    vehicle_id, maintenance_type, maintenance_date, cost,
    description, downtime_hours, odometer_reading, next_due_date,
    service_provider, parts_replaced, labor_cost, parts_cost,
    company_id
  ) VALUES (
    input_data->>'vehicle_id',
    input_data->>'maintenance_type',
    COALESCE((input_data->>'maintenance_date')::timestamptz, NOW()),
    COALESCE((input_data->>'cost')::numeric, 0),
    input_data->>'description',
    (input_data->>'downtime_hours')::numeric,
    (input_data->>'odometer_reading')::integer,
    (input_data->>'next_due_date')::date,
    input_data->>'service_provider',
    CASE WHEN input_data->'parts_replaced' IS NOT NULL 
      THEN ARRAY(SELECT jsonb_array_elements_text(input_data->'parts_replaced'))
      ELSE NULL 
    END,
    (input_data->>'labor_cost')::numeric,
    (input_data->>'parts_cost')::numeric,
    v_company_id
  )
  RETURNING id INTO v_record_id;

  RETURN v_record_id;
END;
$$;