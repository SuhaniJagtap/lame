import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.54.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RecommendationData {
  recommendation_id: string;
  recommendation_type: string;
  title: string;
  description: string;
  severity: string;
  impact_type: string;
  impact_amount: number;
  impact_percentage: number;
  confidence_score: number;
  priority_score: number;
  action_items: string[];
  data_sources: string[];
  estimated_time_to_implement: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { session_token, company_id, cron_token } = await req.json();

    let validatedCompanyId: string;

    // Check if this is a cron job request
    if (cron_token) {
      const expected = Deno.env.get('CRON_SECRET');
      if (!expected || cron_token !== expected) {
        console.error('❌ Invalid cron token');
        throw new Error('Invalid cron token');
      }

      // For cron jobs, company_id is required
      if (!company_id) {
        console.error('❌ Missing company_id for cron job');
        throw new Error('Missing company_id for cron job');
      }

      validatedCompanyId = company_id;
      console.log('🔐 Cron job authenticated for company:', validatedCompanyId);
    } else {
      // Regular session-based authentication
      if (!session_token) {
        console.error('❌ Missing session token');
        throw new Error('Missing session token');
      }

      const { data: sessionData, error: sessionError } = await supabase.rpc(
        'validate_session_token',
        { token: session_token }
      );

      if (sessionError || !sessionData?.[0]?.is_valid) {
        console.error('❌ Invalid session:', sessionError);
        throw new Error('Invalid session token');
      }

      // Get company_id from session
      const { data: profileData } = await supabase
        .from('user_profiles')
        .select('company_id')
        .eq('credential_user_id', sessionData[0].user_id)
        .eq('is_active', true)
        .single();

      if (profileData?.company_id) {
        validatedCompanyId = profileData.company_id;
      } else {
        validatedCompanyId = company_id;
      }

      if (!validatedCompanyId) {
        throw new Error('Company ID is required');
      }

      console.log('🔐 Session authenticated for company:', validatedCompanyId);
    }

    console.log('🤖 Generating recommendations for company:', validatedCompanyId);

    // Fetch analytics for this company
    const { data: analyticsData, error: analyticsError } = await supabase.rpc(
      'get_recommendation_analytics',
      { session_token }
    );

    if (analyticsError) {
      console.error('Analytics error:', analyticsError);
      throw analyticsError;
    }

    console.log('📊 Analytics fetched successfully');

    // Generate recommendations using the same logic as frontend
    const recommendations = generateRecommendations(analyticsData);

    console.log(`✨ Generated ${recommendations.length} recommendations`);

    // Remove previous recommendations for this company to avoid unique constraint violations
    const recommendationIds = recommendations.map(r => r.recommendation_id);
    const { error: deleteError } = await supabase
      .from('recommendation_history')
      .delete()
      .eq('company_id', validatedCompanyId)
      .in('recommendation_id', recommendationIds);

    if (deleteError) {
      console.warn('Delete previous recommendations warning:', deleteError);
    }

    // Insert new recommendations
    const historyRecords = recommendations.map((rec) => ({
      company_id: validatedCompanyId,
      recommendation_id: rec.recommendation_id,
      recommendation_type: rec.recommendation_type,
      title: rec.title,
      description: rec.description,
      severity: rec.severity,
      impact_type: rec.impact_type,
      impact_amount: rec.impact_amount,
      impact_percentage: rec.impact_percentage,
      confidence_score: rec.confidence_score,
      priority_score: rec.priority_score,
      action_items: rec.action_items,
      data_sources: rec.data_sources,
      estimated_time_to_implement: rec.estimated_time_to_implement,
      is_current: true,
    }));

    const { error: insertError } = await supabase
      .from('recommendation_history')
      .insert(historyRecords);

    if (insertError) {
      console.error('Insert error:', insertError);
      throw insertError;
    }

    // Log the generation
    await supabase.from('audit_logs').insert({
      company_id: validatedCompanyId,
      action_type: 'recommendation_generation',
      entity_type: 'system',
      description: `Weekly recommendations generated: ${recommendations.length} recommendations`,
      metadata: { count: recommendations.length, priority_scores: recommendations.map(r => r.priority_score) }
    });

    console.log('✅ Recommendations saved successfully');

    return new Response(
      JSON.stringify({
        success: true,
        count: recommendations.length,
        generated_at: new Date().toISOString(),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('❌ Error generating recommendations:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 400, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

function generateRecommendations(data: any): RecommendationData[] {
  const recs: RecommendationData[] = [];
  const fleet = data.fleet_utilization;
  const costs = data.cost_breakdown;
  const fuel = data.fuel_metrics;
  const perf = data.performance_metrics;

  const baseConfidence = calculateConfidence(data);

  // HIGH PERFORMANCE FLEET (margin > 25%) - Focus on GROWTH
  if (perf.avg_profit_margin > 25 && perf.total_trips > 3) {
    // Growth Opportunity: Idle Vehicle Utilization
    if (fleet.idle_vehicles > 0 && fleet.utilization_rate < 70) {
      const idleVehicleCostPerDay = 235;
      const monthlyIdleCost = fleet.idle_vehicles * idleVehicleCostPerDay * 30;
      const potentialRevenue = fleet.idle_vehicles * perf.avg_revenue_per_trip * 3;

      recs.push({
        recommendation_id: 'growth-idle-vehicles',
        recommendation_type: 'growth',
        title: 'Activate Idle Fleet for Revenue Growth',
        description: `${fleet.idle_vehicles} vehicle(s) are currently idle (${fleet.utilization_rate.toFixed(1)}% fleet utilization). Your current ${perf.avg_profit_margin.toFixed(1)}% margin suggests high profitability - activating idle vehicles could significantly boost revenue.`,
        severity: 'high',
        impact_type: 'revenue',
        impact_amount: potentialRevenue - monthlyIdleCost,
        impact_percentage: (potentialRevenue / perf.total_revenue) * 100,
        confidence_score: baseConfidence + 15,
        priority_score: (potentialRevenue * 0.4) + (baseConfidence * 0.3) + (90 * 0.3),
        action_items: [
          `Each idle vehicle costs ₹${monthlyIdleCost.toLocaleString()}/month in fixed costs`,
          'Target 3-5 additional trips per idle vehicle per month',
          `Potential monthly revenue: ₹${potentialRevenue.toLocaleString()}`,
          'Negotiate contracts with new customers for additional capacity',
          'Consider sub-leasing idle vehicles if direct utilization is not feasible'
        ],
        data_sources: [
          `${fleet.total_vehicles} total vehicles`,
          `${fleet.vehicles_with_trips} active vehicles`,
          `${perf.total_trips} trips analyzed`,
          `${perf.avg_profit_margin.toFixed(1)}% average margin`
        ],
        estimated_time_to_implement: '2-4 weeks',
      });
    }

    // Fleet Expansion Opportunity
    if (fleet.utilization_rate > 80 && perf.profitable_trips / perf.total_trips > 0.9) {
      const newVehicleROI = perf.avg_revenue_per_trip * 10;
      const newVehicleMonthlyFixed = 15000;

      recs.push({
        recommendation_id: 'growth-expansion',
        recommendation_type: 'growth',
        title: 'High Utilization: Consider Fleet Expansion',
        description: `Fleet utilization is ${fleet.utilization_rate.toFixed(1)}% with ${((perf.profitable_trips / perf.total_trips) * 100).toFixed(1)}% trip profitability. Market demand exceeds current capacity.`,
        severity: 'medium',
        impact_type: 'revenue',
        impact_amount: newVehicleROI - newVehicleMonthlyFixed,
        impact_percentage: 15,
        confidence_score: baseConfidence + 10,
        priority_score: (newVehicleROI * 0.3) + (baseConfidence * 0.3) + (fleet.utilization_rate * 0.4),
        action_items: [
          `Current utilization: ${fleet.utilization_rate.toFixed(1)}% (high demand indicator)`,
          'Analyze peak demand periods for capacity planning',
          `ROI projection: ₹${newVehicleROI.toLocaleString()}/vehicle/month`,
          'Consider leasing vehicles initially to minimize capital risk',
          'Evaluate financing options for vehicle acquisition'
        ],
        data_sources: [
          `${fleet.utilization_rate.toFixed(1)}% fleet utilization`,
          `${perf.profitable_trips}/${perf.total_trips} profitable trips`,
          `₹${perf.avg_revenue_per_trip.toLocaleString()} avg revenue/trip`
        ],
        estimated_time_to_implement: '1-3 months',
      });
    }
  }

  // FUEL OPTIMIZATION
  if (fuel.fuel_price_variance > 10 || fuel.avg_fuel_price > 90) {
    const priceStabilizationSavings = (fuel.total_fuel_cost * (fuel.fuel_price_variance / 100)) * 0.5;
    const bulkDiscountSavings = fuel.total_fuel_cost * 0.08;

    recs.push({
      recommendation_id: 'fuel-optimization',
      recommendation_type: 'cost_reduction',
      title: 'Fuel Cost Volatility Detected',
      description: `Fuel prices vary by ₹${fuel.fuel_price_variance.toFixed(2)}/liter (${((fuel.fuel_price_variance / fuel.avg_fuel_price) * 100).toFixed(1)}% variance). Average price is ₹${fuel.avg_fuel_price.toFixed(2)}/liter across ${fuel.total_fuel_entries} entries.`,
      severity: fuel.fuel_price_variance > 15 ? 'high' : 'medium',
      impact_type: 'cost',
      impact_amount: priceStabilizationSavings + bulkDiscountSavings,
      impact_percentage: ((priceStabilizationSavings + bulkDiscountSavings) / fuel.total_fuel_cost) * 100,
      confidence_score: Math.min(baseConfidence + 15, 95),
      priority_score: (priceStabilizationSavings * 0.4) + (baseConfidence * 0.2) + (85 * 0.4),
      action_items: [
        `Standardize refueling locations - current variance: ₹${fuel.fuel_price_variance.toFixed(2)}/L`,
        'Negotiate bulk fuel contracts to lock in lower rates',
        `Potential savings from price stabilization: ₹${priceStabilizationSavings.toLocaleString()}/month`,
        `Additional savings from bulk discounts: ₹${bulkDiscountSavings.toLocaleString()}/month`,
        'Implement fuel card system for better tracking and control'
      ],
      data_sources: [
        `${fuel.total_fuel_entries} fuel entries`,
        `₹${fuel.avg_fuel_price.toFixed(2)}/L average price`,
        `₹${fuel.total_fuel_cost.toLocaleString()} total fuel cost`,
        `${fuel.data_recency_days} days since last entry`
      ],
      estimated_time_to_implement: '2-3 weeks',
    });
  }

  // MAINTENANCE EFFICIENCY
  if (costs.corrective_maintenance_cost > costs.preventive_maintenance_cost && costs.total_maintenance_events > 2) {
    const corrRatio = (costs.corrective_maintenance_cost / costs.total_maintenance_cost) * 100;
    const potentialSavings = costs.emergency_maintenance_cost * 0.6;

    recs.push({
      recommendation_id: 'maintenance-efficiency',
      recommendation_type: 'maintenance',
      title: 'Reactive Maintenance Pattern Detected',
      description: `${corrRatio.toFixed(1)}% of maintenance costs are corrective/emergency. Preventive maintenance ratio is only ${costs.maintenance_ratio.toFixed(1)}%, indicating reactive approach.`,
      severity: corrRatio > 60 ? 'high' : 'medium',
      impact_type: 'cost',
      impact_amount: potentialSavings,
      impact_percentage: (potentialSavings / perf.total_cost) * 100,
      confidence_score: baseConfidence + 12,
      priority_score: (potentialSavings * 0.4) + (baseConfidence * 0.3) + (70 * 0.3),
      action_items: [
        `Current breakdown: ₹${costs.preventive_maintenance_cost.toLocaleString()} preventive vs ₹${costs.corrective_maintenance_cost.toLocaleString()} corrective`,
        'Implement scheduled preventive maintenance program',
        `Emergency maintenance costs: ₹${costs.emergency_maintenance_cost.toLocaleString()} (60% preventable)`,
        `Average downtime: ${costs.avg_downtime_hours.toFixed(1)} hours per event`,
        'Track vehicle health metrics and create maintenance calendars',
        'Train drivers on vehicle inspection protocols'
      ],
      data_sources: [
        `${costs.total_maintenance_events} maintenance events`,
        `${costs.maintenance_ratio.toFixed(1)}% preventive ratio`,
        `₹${costs.total_maintenance_cost.toLocaleString()} total maintenance cost`
      ],
      estimated_time_to_implement: '4-6 weeks',
    });
  }

  // LOW MARGIN OPTIMIZATION
  if (perf.avg_profit_margin < 20 && perf.avg_profit_margin > 0 && perf.total_trips > 3) {
    const marginImprovement = 5;
    const revenueImpact = (perf.total_revenue * marginImprovement) / 100;

    recs.push({
      recommendation_id: 'margin-optimization',
      recommendation_type: 'efficiency',
      title: 'Profit Margin Optimization Opportunity',
      description: `Current margin is ${perf.avg_profit_margin.toFixed(1)}%, below industry standard of 25-30%. ${perf.profitable_trips} out of ${perf.total_trips} trips are profitable.`,
      severity: perf.avg_profit_margin < 10 ? 'critical' : 'high',
      impact_type: 'margin',
      impact_amount: revenueImpact,
      impact_percentage: marginImprovement,
      confidence_score: baseConfidence + 8,
      priority_score: (revenueImpact * 0.5) + (baseConfidence * 0.2) + (80 * 0.3),
      action_items: [
        `Target: Improve margin from ${perf.avg_profit_margin.toFixed(1)}% to ${(perf.avg_profit_margin + marginImprovement).toFixed(1)}%`,
        'Review pricing strategy for low-margin routes',
        `Current cost per km: ₹${perf.avg_cost_per_km.toFixed(2)} - identify reduction opportunities`,
        'Analyze unprofitable trips to identify patterns',
        'Consider minimum pricing thresholds for trip acceptance',
        'Optimize route planning to reduce empty miles'
      ],
      data_sources: [
        `${perf.total_trips} trips analyzed`,
        `${perf.avg_profit_margin.toFixed(1)}% average margin`,
        `₹${perf.total_revenue.toLocaleString()} total revenue`,
        `${((perf.profitable_trips / perf.total_trips) * 100).toFixed(1)}% trip profitability rate`
      ],
      estimated_time_to_implement: '3-4 weeks',
    });
  }

  // VEHICLE UTILIZATION
  if (fleet.avg_trips_per_vehicle < 2 && fleet.vehicles_with_trips > 0 && perf.total_trips > 3) {
    const targetTrips = 4;
    const additionalRevenue = (targetTrips - fleet.avg_trips_per_vehicle) * fleet.vehicles_with_trips * perf.avg_revenue_per_trip;

    recs.push({
      recommendation_id: 'vehicle-utilization',
      recommendation_type: 'efficiency',
      title: 'Low Vehicle Trip Frequency',
      description: `Active vehicles average only ${fleet.avg_trips_per_vehicle.toFixed(1)} trips each. Industry standard is 4-6 trips per vehicle per month.`,
      severity: 'medium',
      impact_type: 'revenue',
      impact_amount: additionalRevenue,
      impact_percentage: (additionalRevenue / perf.total_revenue) * 100,
      confidence_score: baseConfidence,
      priority_score: (additionalRevenue * 0.4) + (baseConfidence * 0.3) + (65 * 0.3),
      action_items: [
        `Current: ${fleet.avg_trips_per_vehicle.toFixed(1)} trips/vehicle - Target: 4+ trips/vehicle`,
        'Identify barriers to higher trip frequency per vehicle',
        `Revenue opportunity: ₹${additionalRevenue.toLocaleString()}/month`,
        'Improve load planning and route consolidation',
        'Reduce turnaround time between trips',
        'Consider driver incentives for trip volume'
      ],
      data_sources: [
        `${fleet.vehicles_with_trips} active vehicles`,
        `${perf.total_trips} total trips`,
        `${fleet.avg_trips_per_vehicle.toFixed(1)} avg trips/vehicle`,
        `₹${perf.avg_revenue_per_trip.toLocaleString()} avg revenue/trip`
      ],
      estimated_time_to_implement: '2-4 weeks',
    });
  }

  // Ensure at least 3 recommendations
  if (recs.length < 3) {
    recs.push({
      recommendation_id: 'best-practice-data',
      recommendation_type: 'efficiency',
      title: 'Enhance Data Collection for Better Insights',
      description: `Current data completeness: ${perf.data_completeness.toFixed(1)}%. More comprehensive data will improve recommendation accuracy and identify additional opportunities.`,
      severity: 'low',
      impact_type: 'margin',
      impact_amount: 500,
      impact_percentage: 2,
      confidence_score: baseConfidence,
      priority_score: 50,
      action_items: [
        'Record detailed trip costs for all dispatches',
        'Track fuel consumption per trip systematically',
        'Maintain regular maintenance logs',
        'Implement GPS tracking for accurate distance/time data',
        'Set up automated data collection where possible'
      ],
      data_sources: [
        `${perf.total_trips} trips with complete data`,
        `${fuel.total_fuel_entries} fuel entries`,
        `${costs.total_maintenance_events} maintenance records`
      ],
      estimated_time_to_implement: '1-2 weeks',
    });
  }

  return recs.sort((a, b) => b.priority_score - a.priority_score);
}

function calculateConfidence(data: any): number {
  const perf = data.performance_metrics;
  const fuel = data.fuel_metrics;
  const costs = data.cost_breakdown;

  const dataPoints = [
    perf.total_trips >= 5 ? 30 : (perf.total_trips / 5) * 30,
    fuel.total_fuel_entries >= 10 ? 25 : (fuel.total_fuel_entries / 10) * 25,
    costs.total_maintenance_events >= 3 ? 20 : (costs.total_maintenance_events / 3) * 20,
    fuel.data_recency_days <= 7 ? 15 : Math.max(0, 15 - (fuel.data_recency_days - 7)),
    perf.margin_variance < 10 ? 10 : Math.max(0, 10 - perf.margin_variance / 2)
  ];

  return Math.round(dataPoints.reduce((sum, val) => sum + val, 0));
}
