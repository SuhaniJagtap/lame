import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export interface RecommendationAnalytics {
  fleet_utilization: {
    total_vehicles: number;
    active_vehicles: number;
    vehicles_with_trips: number;
    idle_vehicles: number;
    utilization_rate: number;
    avg_trips_per_vehicle: number;
  };
  cost_breakdown: {
    total_maintenance_cost: number;
    preventive_maintenance_cost: number;
    corrective_maintenance_cost: number;
    emergency_maintenance_cost: number;
    maintenance_ratio: number;
    avg_downtime_hours: number;
    total_maintenance_events: number;
  };
  fuel_metrics: {
    total_fuel_entries: number;
    total_fuel_cost: number;
    avg_fuel_price: number;
    fuel_price_variance: number;
    total_liters: number;
    data_recency_days: number;
  };
  performance_metrics: {
    total_trips: number;
    profitable_trips: number;
    total_revenue: number;
    total_cost: number;
    total_profit: number;
    avg_profit_margin: number;
    margin_variance: number;
    avg_revenue_per_trip: number;
    avg_cost_per_km: number;
    data_completeness: number;
  };
  generated_at: string;
  data_period: string;
}

export interface DynamicRecommendation {
  id: string;
  type: 'growth' | 'cost_reduction' | 'efficiency' | 'maintenance' | 'risk_mitigation';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  impact: {
    type: 'cost' | 'revenue' | 'margin';
    amount: number;
    percentage: number;
  };
  actionItems: string[];
  estimatedTimeToImplement: string;
  confidence: number;
  priorityScore: number;
  dataSources: string[];
}

export const useRecommendationAnalytics = () => {
  const { customAuth } = useAuth();
  const token = customAuth?.customSession?.sessionToken;

  const query = useQuery({
    queryKey: ['recommendation-analytics', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_recommendation_analytics', { session_token: token! });
      if (error) {
        toast.error(error.message);
        throw new Error(error.message);
      }
      const analyticsData = data as unknown as RecommendationAnalytics | null;
      if (analyticsData) {
        // Persist generated recommendations via edge function (best-effort)
        supabase.functions
          .invoke('generate-recommendations', { body: { session_token: token } })
          .catch((e) => console.error('Failed to save recommendations:', e));
      }
      return analyticsData;
    },
  });

  const analytics = query.data ?? null;
  const recommendations = useMemo<DynamicRecommendation[]>(
    () => (analytics ? generateDynamicRecommendations(analytics) : []),
    [analytics],
  );

  // Generate dynamic recommendations based on real data
  function generateDynamicRecommendations(data: RecommendationAnalytics): DynamicRecommendation[] {
    const recs: DynamicRecommendation[] = [];
    const fleet = data.fleet_utilization;
    const costs = data.cost_breakdown;
    const fuel = data.fuel_metrics;
    const perf = data.performance_metrics;

    // Calculate confidence score based on data completeness
    const calculateConfidence = (): number => {
      const dataPoints = [
        perf.total_trips >= 5 ? 30 : (perf.total_trips / 5) * 30,
        fuel.total_fuel_entries >= 10 ? 25 : (fuel.total_fuel_entries / 10) * 25,
        costs.total_maintenance_events >= 3 ? 20 : (costs.total_maintenance_events / 3) * 20,
        fuel.data_recency_days <= 7 ? 15 : Math.max(0, 15 - (fuel.data_recency_days - 7)),
        perf.margin_variance < 10 ? 10 : Math.max(0, 10 - perf.margin_variance / 2)
      ];
      return Math.round(dataPoints.reduce((sum, val) => sum + val, 0));
    };

    const baseConfidence = calculateConfidence();

    // HIGH PERFORMANCE FLEET (margin > 25%) - Focus on GROWTH
    if (perf.avg_profit_margin > 25 && perf.total_trips > 3) {
      // Growth Opportunity: Idle Vehicle Utilization
      if (fleet.idle_vehicles > 0 && fleet.utilization_rate < 70) {
        const idleVehicleCostPerDay = 235; // ₹175 insurance + ₹60 permit
        const monthlyIdleCost = fleet.idle_vehicles * idleVehicleCostPerDay * 30;
        const potentialRevenue = fleet.idle_vehicles * perf.avg_revenue_per_trip * 3; // 3 trips/month conservative

        recs.push({
          id: 'growth-idle-vehicles',
          type: 'growth',
          severity: 'high',
          title: 'Activate Idle Fleet for Revenue Growth',
          description: `${fleet.idle_vehicles} vehicle(s) are currently idle (${fleet.utilization_rate.toFixed(1)}% fleet utilization). Your current ${perf.avg_profit_margin.toFixed(1)}% margin suggests high profitability - activating idle vehicles could significantly boost revenue.`,
          impact: {
            type: 'revenue',
            amount: potentialRevenue - monthlyIdleCost,
            percentage: (potentialRevenue / perf.total_revenue) * 100
          },
          actionItems: [
            `Each idle vehicle costs ₹${monthlyIdleCost.toLocaleString()}/month in fixed costs`,
            'Target 3-5 additional trips per idle vehicle per month',
            `Potential monthly revenue: ₹${potentialRevenue.toLocaleString()}`,
            'Negotiate contracts with new customers for additional capacity',
'Consider sub-leasing idle vehicles if direct utilization is not feasible'
          ],
          estimatedTimeToImplement: '2-4 weeks',
          confidence: baseConfidence + 15,
          priorityScore: (potentialRevenue * 0.4) + (baseConfidence * 0.3) + (90 * 0.3),
          dataSources: [
            `${fleet.total_vehicles} total vehicles`,
            `${fleet.vehicles_with_trips} active vehicles`,
            `${perf.total_trips} trips analyzed`,
            `${perf.avg_profit_margin.toFixed(1)}% average margin`
          ]
        });
      }

      // Fleet Expansion Opportunity
      if (fleet.utilization_rate > 80 && perf.profitable_trips / perf.total_trips > 0.9) {
        const newVehicleROI = perf.avg_revenue_per_trip * 10; // 10 trips/month
        const newVehicleMonthlyFixed = 15000; // Depreciation + insurance + permit

        recs.push({
          id: 'growth-expansion',
          type: 'growth',
          severity: 'medium',
          title: 'High Utilization: Consider Fleet Expansion',
          description: `Fleet utilization is ${fleet.utilization_rate.toFixed(1)}% with ${((perf.profitable_trips / perf.total_trips) * 100).toFixed(1)}% trip profitability. Market demand exceeds current capacity.`,
          impact: {
            type: 'revenue',
            amount: newVehicleROI - newVehicleMonthlyFixed,
            percentage: 15
          },
          actionItems: [
            `Current utilization: ${fleet.utilization_rate.toFixed(1)}% (high demand indicator)`,
            'Analyze peak demand periods for capacity planning',
            `ROI projection: ₹${newVehicleROI.toLocaleString()}/vehicle/month`,
            'Consider leasing vehicles initially to minimize capital risk',
            'Evaluate financing options for vehicle acquisition'
          ],
          estimatedTimeToImplement: '1-3 months',
          confidence: baseConfidence + 10,
          priorityScore: (newVehicleROI * 0.3) + (baseConfidence * 0.3) + (fleet.utilization_rate * 0.4),
          dataSources: [
            `${fleet.utilization_rate.toFixed(1)}% fleet utilization`,
            `${perf.profitable_trips}/${perf.total_trips} profitable trips`,
            `₹${perf.avg_revenue_per_trip.toLocaleString()} avg revenue/trip`
          ]
        });
      }
    }

    // FUEL OPTIMIZATION (if variance > 10% or avg price > ₹90)
    if (fuel.fuel_price_variance > 10 || fuel.avg_fuel_price > 90) {
      const priceStabilizationSavings = (fuel.total_fuel_cost * (fuel.fuel_price_variance / 100)) * 0.5;
      const bulkDiscountSavings = fuel.total_fuel_cost * 0.08; // 8% typical bulk discount

      recs.push({
        id: 'fuel-optimization',
        type: 'cost_reduction',
        severity: fuel.fuel_price_variance > 15 ? 'high' : 'medium',
        title: 'Fuel Cost Volatility Detected',
        description: `Fuel prices vary by ₹${fuel.fuel_price_variance.toFixed(2)}/liter (${((fuel.fuel_price_variance / fuel.avg_fuel_price) * 100).toFixed(1)}% variance). Average price is ₹${fuel.avg_fuel_price.toFixed(2)}/liter across ${fuel.total_fuel_entries} entries.`,
        impact: {
          type: 'cost',
          amount: priceStabilizationSavings + bulkDiscountSavings,
          percentage: ((priceStabilizationSavings + bulkDiscountSavings) / fuel.total_fuel_cost) * 100
        },
        actionItems: [
          `Standardize refueling locations - current variance: ₹${fuel.fuel_price_variance.toFixed(2)}/L`,
          'Negotiate bulk fuel contracts to lock in lower rates',
          `Potential savings from price stabilization: ₹${priceStabilizationSavings.toLocaleString()}/month`,
          `Additional savings from bulk discounts: ₹${bulkDiscountSavings.toLocaleString()}/month`,
          'Implement fuel card system for better tracking and control'
        ],
        estimatedTimeToImplement: '2-3 weeks',
        confidence: Math.min(baseConfidence + 15, 95),
        priorityScore: (priceStabilizationSavings * 0.4) + (baseConfidence * 0.2) + (85 * 0.4),
        dataSources: [
          `${fuel.total_fuel_entries} fuel entries`,
          `₹${fuel.avg_fuel_price.toFixed(2)}/L average price`,
          `₹${fuel.total_fuel_cost.toLocaleString()} total fuel cost`,
          `${fuel.data_recency_days} days since last entry`
        ]
      });
    }

    // MAINTENANCE EFFICIENCY (if corrective > preventive)
    if (costs.corrective_maintenance_cost > costs.preventive_maintenance_cost && costs.total_maintenance_events > 2) {
      const corrRatio = (costs.corrective_maintenance_cost / costs.total_maintenance_cost) * 100;
      const potentialSavings = costs.emergency_maintenance_cost * 0.6; // 60% of emergency costs preventable

      recs.push({
        id: 'maintenance-efficiency',
        type: 'maintenance',
        severity: corrRatio > 60 ? 'high' : 'medium',
        title: 'Reactive Maintenance Pattern Detected',
        description: `${corrRatio.toFixed(1)}% of maintenance costs are corrective/emergency. Preventive maintenance ratio is only ${costs.maintenance_ratio.toFixed(1)}%, indicating reactive approach.`,
        impact: {
          type: 'cost',
          amount: potentialSavings,
          percentage: (potentialSavings / perf.total_cost) * 100
        },
        actionItems: [
          `Current breakdown: ₹${costs.preventive_maintenance_cost.toLocaleString()} preventive vs ₹${costs.corrective_maintenance_cost.toLocaleString()} corrective`,
          'Implement scheduled preventive maintenance program',
          `Emergency maintenance costs: ₹${costs.emergency_maintenance_cost.toLocaleString()} (60% preventable)`,
          `Average downtime: ${costs.avg_downtime_hours.toFixed(1)} hours per event`,
          'Track vehicle health metrics and create maintenance calendars',
          'Train drivers on vehicle inspection protocols'
        ],
        estimatedTimeToImplement: '4-6 weeks',
        confidence: baseConfidence + 12,
        priorityScore: (potentialSavings * 0.4) + (baseConfidence * 0.3) + (70 * 0.3),
        dataSources: [
          `${costs.total_maintenance_events} maintenance events`,
          `${costs.maintenance_ratio.toFixed(1)}% preventive ratio`,
          `₹${costs.total_maintenance_cost.toLocaleString()} total maintenance cost`
        ]
      });
    }

    // LOW MARGIN OPTIMIZATION (if margin < 20%)
    if (perf.avg_profit_margin < 20 && perf.avg_profit_margin > 0 && perf.total_trips > 3) {
      const marginImprovement = 5; // Target 5% margin improvement
      const revenueImpact = (perf.total_revenue * marginImprovement) / 100;

      recs.push({
        id: 'margin-optimization',
        type: 'efficiency',
        severity: perf.avg_profit_margin < 10 ? 'critical' : 'high',
        title: 'Profit Margin Optimization Opportunity',
        description: `Current margin is ${perf.avg_profit_margin.toFixed(1)}%, below industry standard of 25-30%. ${perf.profitable_trips} out of ${perf.total_trips} trips are profitable.`,
        impact: {
          type: 'margin',
          amount: revenueImpact,
          percentage: marginImprovement
        },
        actionItems: [
          `Target: Improve margin from ${perf.avg_profit_margin.toFixed(1)}% to ${(perf.avg_profit_margin + marginImprovement).toFixed(1)}%`,
          'Review pricing strategy for low-margin routes',
          `Current cost per km: ₹${perf.avg_cost_per_km.toFixed(2)} - identify reduction opportunities`,
          'Analyze unprofitable trips to identify patterns',
          'Consider minimum pricing thresholds for trip acceptance',
          'Optimize route planning to reduce empty miles'
        ],
        estimatedTimeToImplement: '3-4 weeks',
        confidence: baseConfidence + 8,
        priorityScore: (revenueImpact * 0.5) + (baseConfidence * 0.2) + (80 * 0.3),
        dataSources: [
          `${perf.total_trips} trips analyzed`,
          `${perf.avg_profit_margin.toFixed(1)}% average margin`,
          `₹${perf.total_revenue.toLocaleString()} total revenue`,
          `${((perf.profitable_trips / perf.total_trips) * 100).toFixed(1)}% trip profitability rate`
        ]
      });
    }

    // VEHICLE UTILIZATION (if avg trips < 2 per active vehicle)
    if (fleet.avg_trips_per_vehicle < 2 && fleet.vehicles_with_trips > 0 && perf.total_trips > 3) {
      const targetTrips = 4; // Target 4 trips per vehicle
      const additionalRevenue = (targetTrips - fleet.avg_trips_per_vehicle) * fleet.vehicles_with_trips * perf.avg_revenue_per_trip;

      recs.push({
        id: 'vehicle-utilization',
        type: 'efficiency',
        severity: 'medium',
        title: 'Low Vehicle Trip Frequency',
        description: `Active vehicles average only ${fleet.avg_trips_per_vehicle.toFixed(1)} trips each. Industry standard is 4-6 trips per vehicle per month.`,
        impact: {
          type: 'revenue',
          amount: additionalRevenue,
          percentage: (additionalRevenue / perf.total_revenue) * 100
        },
        actionItems: [
          `Current: ${fleet.avg_trips_per_vehicle.toFixed(1)} trips/vehicle - Target: 4+ trips/vehicle`,
          'Identify barriers to higher trip frequency per vehicle',
          `Revenue opportunity: ₹${additionalRevenue.toLocaleString()}/month`,
          'Improve load planning and route consolidation',
          'Reduce turnaround time between trips',
          'Consider driver incentives for trip volume'
        ],
        estimatedTimeToImplement: '2-4 weeks',
        confidence: baseConfidence,
        priorityScore: (additionalRevenue * 0.4) + (baseConfidence * 0.3) + (65 * 0.3),
        dataSources: [
          `${fleet.vehicles_with_trips} active vehicles`,
          `${perf.total_trips} total trips`,
          `${fleet.avg_trips_per_vehicle.toFixed(1)} avg trips/vehicle`,
          `₹${perf.avg_revenue_per_trip.toLocaleString()} avg revenue/trip`
        ]
      });
    }

    // Ensure at least 3 recommendations
    if (recs.length < 3) {
      recs.push({
        id: 'best-practice-data',
        type: 'efficiency',
        severity: 'low',
        title: 'Enhance Data Collection for Better Insights',
        description: `Current data completeness: ${perf.data_completeness.toFixed(1)}%. More comprehensive data will improve recommendation accuracy and identify additional opportunities.`,
        impact: {
          type: 'margin',
          amount: 500,
          percentage: 2
        },
        actionItems: [
          'Record detailed trip costs for all dispatches',
          'Track fuel consumption per trip systematically',
          'Maintain regular maintenance logs',
          'Implement GPS tracking for accurate distance/time data',
          'Set up automated data collection where possible'
        ],
        estimatedTimeToImplement: '1-2 weeks',
        confidence: baseConfidence,
        priorityScore: 50,
        dataSources: [
          `${perf.total_trips} trips with complete data`,
          `${fuel.total_fuel_entries} fuel entries`,
          `${costs.total_maintenance_events} maintenance records`
        ]
      });
    }

    // Sort by priority score (descending)
    return recs.sort((a, b) => b.priorityScore - a.priorityScore);
  }

  return {
    analytics,
    recommendations,
    loading: query.isLoading,
    error: query.error ? (query.error as Error).message : null,
    refetch: query.refetch,
  };
};
