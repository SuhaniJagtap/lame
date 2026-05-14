-- Fix get_recommendation_analytics with correct fuel_entries column names

CREATE OR REPLACE FUNCTION public.get_recommendation_analytics(session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_user_id text;
  v_is_valid boolean;
  v_user_role user_role;
  v_company_id uuid;
  v_result jsonb;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get user role and company
  SELECT up.role, uc.company_id INTO v_user_role, v_company_id
  FROM public.user_profiles up
  LEFT JOIN public.user_credentials uc ON uc.user_id = up.credential_user_id
  WHERE up.credential_user_id = v_user_id
    AND up.is_active = true
  LIMIT 1;

  -- Build comprehensive analytics
  v_result := jsonb_build_object(
    'generated_at', now(),
    'data_period', '90 days',
    
    -- Fleet Utilization Metrics
    'fleet_utilization', (
      SELECT jsonb_build_object(
        'total_vehicles', COALESCE((SELECT COUNT(*) FROM vehicles), 0),
        'active_vehicles', COALESCE((SELECT COUNT(*) FROM vehicles WHERE status IN ('available', 'in_transit', 'loading')), 0),
        'vehicles_with_trips', COALESCE((SELECT COUNT(DISTINCT vehicle) FROM dispatch_logs WHERE created_at >= NOW() - INTERVAL '90 days'), 0),
        'idle_vehicles', COALESCE(
          (SELECT COUNT(*) FROM vehicles WHERE status = 'available') - 
          (SELECT COUNT(DISTINCT vehicle) FROM dispatch_logs WHERE created_at >= NOW() - INTERVAL '90 days'),
          0
        ),
        'utilization_rate', COALESCE(
          CASE 
            WHEN (SELECT COUNT(*) FROM vehicles) > 0 THEN
              ((SELECT COUNT(DISTINCT vehicle) FROM dispatch_logs WHERE created_at >= NOW() - INTERVAL '90 days')::numeric / 
               (SELECT COUNT(*) FROM vehicles)::numeric) * 100
            ELSE 0
          END,
          0
        ),
        'avg_trips_per_vehicle', COALESCE(
          CASE
            WHEN (SELECT COUNT(DISTINCT vehicle) FROM dispatch_logs WHERE created_at >= NOW() - INTERVAL '90 days') > 0 THEN
              (SELECT COUNT(*)::numeric FROM dispatch_logs WHERE created_at >= NOW() - INTERVAL '90 days') /
              (SELECT COUNT(DISTINCT vehicle) FROM dispatch_logs WHERE created_at >= NOW() - INTERVAL '90 days')::numeric
            ELSE 0
          END,
          0
        )
      )
    ),
    
    -- Cost Breakdown (Maintenance)
    'cost_breakdown', (
      SELECT jsonb_build_object(
        'total_maintenance_cost', COALESCE(SUM(cost), 0),
        'preventive_maintenance_cost', COALESCE(SUM(CASE WHEN maintenance_type IN ('Preventive', 'Scheduled') THEN cost ELSE 0 END), 0),
        'corrective_maintenance_cost', COALESCE(SUM(CASE WHEN maintenance_type IN ('Corrective', 'Repair') THEN cost ELSE 0 END), 0),
        'emergency_maintenance_cost', COALESCE(SUM(CASE WHEN maintenance_type = 'Emergency' THEN cost ELSE 0 END), 0),
        'maintenance_ratio', COALESCE(
          CASE 
            WHEN SUM(cost) > 0 THEN
              (SUM(CASE WHEN maintenance_type IN ('Preventive', 'Scheduled') THEN cost ELSE 0 END) / SUM(cost)) * 100
            ELSE 0
          END,
          0
        ),
        'avg_downtime_hours', COALESCE(AVG(downtime_hours), 0),
        'total_maintenance_events', COALESCE(COUNT(*), 0)
      )
      FROM maintenance_records
      WHERE maintenance_date >= NOW() - INTERVAL '90 days'
    ),
    
    -- Fuel Metrics (FIXED: correct column names from fuel_entries table)
    'fuel_metrics', (
      SELECT jsonb_build_object(
        'total_fuel_entries', COALESCE(COUNT(*), 0),
        'total_fuel_cost', COALESCE(SUM(total_fuel_cost), 0),
        'avg_fuel_price', COALESCE(AVG(fuel_price_per_liter), 0),
        'fuel_price_variance', COALESCE(STDDEV(fuel_price_per_liter), 0),
        'total_liters', COALESCE(SUM(fuel_quantity_liters), 0),
        'data_recency_days', COALESCE(EXTRACT(DAY FROM NOW() - MAX(fueling_date)), 999)
      )
      FROM fuel_entries
      WHERE fueling_date >= NOW() - INTERVAL '90 days'
    ),
    
    -- Performance Metrics
    'performance_metrics', (
      SELECT jsonb_build_object(
        'total_trips', COALESCE(COUNT(*), 0),
        'profitable_trips', COALESCE(COUNT(*) FILTER (WHERE is_profitable = true), 0),
        'total_revenue', COALESCE(SUM(total_revenue), 0),
        'total_cost', COALESCE(SUM(total_cost), 0),
        'total_profit', COALESCE(SUM(gross_profit), 0),
        'avg_profit_margin', COALESCE(AVG(profit_margin), 0),
        'margin_variance', COALESCE(STDDEV(profit_margin), 0),
        'avg_revenue_per_trip', COALESCE(AVG(total_revenue), 0),
        'avg_cost_per_km', COALESCE(
          CASE 
            WHEN SUM(distance_km) > 0 THEN SUM(total_cost) / SUM(distance_km)
            ELSE 0
          END,
          0
        ),
        'data_completeness', COALESCE(
          CASE 
            WHEN COUNT(*) > 0 THEN
              (COUNT(*) FILTER (WHERE selling_price IS NOT NULL AND distance_km IS NOT NULL AND duration_hours IS NOT NULL)::numeric / 
               COUNT(*)::numeric) * 100
            ELSE 0
          END,
          0
        )
      )
      FROM trip_analysis
      WHERE created_at >= NOW() - INTERVAL '90 days'
    )
  );

  RETURN v_result;
END;
$function$;