import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Truck,
  BarChart3,
  AlertTriangle,
  CheckCircle,
  Download,
  RefreshCw,
  Calculator
} from 'lucide-react';
import { useTripProfitability } from '@/hooks/useTripProfitability';
import { useInventory } from '@/hooks/useInventory';
import { useMaintenance } from '@/hooks/useMaintenance';
import { RecommendationImplementationTracker } from '@/components/analytics/RecommendationImplementationTracker';
import { RecommendationHistoryViewer } from '@/components/analytics/RecommendationHistoryViewer';
import * as XLSX from 'xlsx';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  Legend, 
  ResponsiveContainer,
  Area,
  AreaChart
} from 'recharts';

// Smart number formatting utility
const formatCurrency = (amount: number, compact = false): string => {
  const absAmount = Math.abs(amount);
  
  if (compact) {
    // For compact display - use Indian numbering system
    if (absAmount >= 10000000) { // 1 Crore and above
      return `₹${(amount / 10000000).toFixed(2)}Cr`;
    } else if (absAmount >= 100000) { // 1 Lakh and above
      return `₹${(amount / 100000).toFixed(2)}L`;
    } else if (absAmount >= 1000) { // 1 Thousand and above
      return `₹${(amount / 1000).toFixed(1)}K`;
    }
  }
  
  // For full display - remove decimals if whole number
  if (absAmount >= 1000) {
    return `₹${amount.toLocaleString('en-IN', { 
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    })}`;
  }
  
  return `₹${amount.toLocaleString('en-IN', { 
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

interface ProfitabilityDashboardProps {
  className?: string;
  hideHeader?: boolean;
}

export const ProfitabilityDashboard: React.FC<ProfitabilityDashboardProps> = ({ className, hideHeader = false }) => {
  const { 
    tripAnalysis, 
    enhancedDispatchLogs, 
    fuelEntries,
    vehicleOperatingCosts,
    loading, 
    refetch, 
    bulkCalculateProfitability 
  } = useTripProfitability();
  const { vehicles, dispatchLogs } = useInventory();
  const { maintenanceRecords, getMaintenanceStats, getUpcomingMaintenance, getOverdueMaintenance } = useMaintenance();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleBulkCalculate = async () => {
    setIsCalculating(true);
    try {
      await bulkCalculateProfitability();
    } finally {
      setIsCalculating(false);
    }
  };

  // Calculate comprehensive analytics from real database data
  const analytics = useMemo(() => {
    console.log('💰 ProfitabilityDashboard analytics calculation:', {
      tripAnalysisCount: tripAnalysis?.length || 0,
      dispatchLogsCount: enhancedDispatchLogs?.length || 0,
      vehiclesCount: vehicles?.length || 0,
      loading: loading
    });

    if (!tripAnalysis.length && !enhancedDispatchLogs.length) {
      console.log('💰 No trip analysis or dispatch data available');
      return {
        totalRevenue: 0,
        totalCost: 0,
        totalProfit: 0,
        averageMargin: 0,
        profitableTrips: 0,
        totalTrips: 0,
        topPerformingVehicles: [],
        costBreakdown: {},
        profitabilityTrend: 'stable',
        recommendations: []
      };
    }

    // Calculate from actual trip analysis data
    const totalRevenue = tripAnalysis.reduce((sum, trip) => sum + (Number(trip.total_revenue) || 0), 0);
    const totalCost = tripAnalysis.reduce((sum, trip) => sum + (Number(trip.total_cost) || 0), 0);
    const totalProfit = totalRevenue - totalCost;
    const averageMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
    const profitableTrips = tripAnalysis.filter(trip => trip.is_profitable === true).length;
    const totalTrips = tripAnalysis.length;

    // Include dispatches without analysis as potential trips
    const dispatchesWithoutAnalysis = enhancedDispatchLogs.filter(dispatch => 
      !tripAnalysis.some(analysis => analysis.dispatch_id === dispatch.id) && 
      dispatch.selling_price && dispatch.selling_price > 0
    );
    
    const additionalRevenue = dispatchesWithoutAnalysis.reduce((sum, dispatch) => 
      sum + (Number(dispatch.selling_price) || 0), 0
    );
    const additionalTrips = dispatchesWithoutAnalysis.length;
    
    const finalTotalRevenue = totalRevenue + additionalRevenue;
    const finalTotalTrips = totalTrips + additionalTrips;

    // Enhanced vehicle performance analysis with real data
    const vehiclePerformance = enhancedDispatchLogs.reduce((acc, dispatch) => {
      if (!dispatch.vehicle) return acc;
      
      if (!acc[dispatch.vehicle]) {
        acc[dispatch.vehicle] = {
          vehicle: dispatch.vehicle,
          trips: 0,
          revenue: 0,
          profit: 0,
          margin: 0,
          totalCost: 0,
          profitableTrips: 0
        };
      }

      // Find corresponding trip analysis
      const analysis = tripAnalysis.find(t => t.dispatch_id === dispatch.id);
      
      acc[dispatch.vehicle].trips += 1;
      
      if (analysis) {
        // Use calculated data from trip analysis
        acc[dispatch.vehicle].revenue += Number(analysis.total_revenue) || 0;
        acc[dispatch.vehicle].profit += Number(analysis.gross_profit) || 0;
        acc[dispatch.vehicle].totalCost += Number(analysis.total_cost) || 0;
        if (analysis.is_profitable) {
          acc[dispatch.vehicle].profitableTrips += 1;
        }
      } else if (dispatch.selling_price) {
        // Use dispatch data if no analysis available
        const revenue = Number(dispatch.selling_price) || 0;
        const estimatedCost = revenue * 0.7; // Estimate 30% margin
        acc[dispatch.vehicle].revenue += revenue;
        acc[dispatch.vehicle].profit += (revenue - estimatedCost);
        acc[dispatch.vehicle].totalCost += estimatedCost;
      }
      
      return acc;
    }, {} as Record<string, any>);

    // Calculate margins and performance metrics for vehicles
    Object.keys(vehiclePerformance).forEach(vehicle => {
      const perf = vehiclePerformance[vehicle];
      perf.margin = perf.revenue > 0 ? (perf.profit / perf.revenue) * 100 : 0;
      perf.profitabilityRate = perf.trips > 0 ? (perf.profitableTrips / perf.trips) * 100 : 0;
      perf.avgRevenuePerTrip = perf.trips > 0 ? perf.revenue / perf.trips : 0;
      perf.avgCostPerTrip = perf.trips > 0 ? perf.totalCost / perf.trips : 0;
    });

    const topPerformingVehicles = Object.values(vehiclePerformance)
      .sort((a: any, b: any) => {
        // Sort by profit first, then by margin
        if (Math.abs(b.profit - a.profit) < 1000) {
          return b.margin - a.margin;
        }
        return b.profit - a.profit;
      })
      .slice(0, 5);

    // Real cost breakdown from dispatch data
    const costBreakdown = enhancedDispatchLogs.reduce((acc, dispatch) => {
      const fuelCost = Number(dispatch.toll_charges) || 0; // Using toll_charges as fuel proxy
      const driverCost = Number(dispatch.driver_wage) || 0;
      const loadingCost = Number(dispatch.loading_unloading_cost) || 0;
      
      acc.fuel = (acc.fuel || 0) + fuelCost;
      acc.driver = (acc.driver || 0) + driverCost;
      acc.loading = (acc.loading || 0) + loadingCost;
      acc.overhead = (acc.overhead || 0) + (fuelCost + driverCost + loadingCost) * 0.15; // 15% overhead
      return acc;
    }, {} as Record<string, number>);

    return {
      totalRevenue: finalTotalRevenue,
      totalCost,
      totalProfit,
      averageMargin,
      profitableTrips,
      totalTrips: finalTotalTrips,
      topPerformingVehicles,
      costBreakdown,
      profitabilityTrend: totalProfit > 0 ? 'positive' : 'negative',
      dispatchesWithoutAnalysis: dispatchesWithoutAnalysis.length,
      averageRevenuePerTrip: finalTotalTrips > 0 ? finalTotalRevenue / finalTotalTrips : 0
    };
  }, [tripAnalysis, enhancedDispatchLogs]);

  // ====== FLEET UTILIZATION METRICS ======
  const fleetMetrics = useMemo(() => {
    if (!vehicles || !enhancedDispatchLogs) {
      return {
        totalVehicles: 0,
        activeVehicles: 0,
        vehiclesUsed: 0,
        utilizationRate: 0,
        tripsPerVehicle: 0,
        avgCapacityUtilization: 0,
        idleVehicles: 0,
        idleVehicleList: []
      };
    }

    const totalVehicles = vehicles.length || 0;
    const activeVehicles = vehicles.filter(v => v.status === 'active').length || 0;
    
    // Calculate vehicles used in last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentDispatches = enhancedDispatchLogs.filter(d => 
      new Date(d.dispatch_time) >= thirtyDaysAgo
    );
    
    const vehiclesUsed = new Set(recentDispatches.map(d => d.vehicle)).size;
    const utilizationRate = totalVehicles > 0 ? (vehiclesUsed / totalVehicles) * 100 : 0;
    
    // Average trips per vehicle per month
    const tripsPerVehicle = vehiclesUsed > 0 ? recentDispatches.length / vehiclesUsed : 0;
    
    // Capacity utilization per trip (quantity vs vehicle capacity)
    const capacityUtilization = enhancedDispatchLogs.map(dispatch => {
      const vehicle = vehicles?.find(v => v.vehicle_id === dispatch.vehicle);
      // Type cast to access capacity_kg which may not be in the type definition
      const vehicleCapacity = (vehicle as any)?.capacity_kg;
      if (!vehicle || !vehicleCapacity || !dispatch.quantity) return 0;
      return (dispatch.quantity / vehicleCapacity) * 100;
    }).filter(v => v > 0);
    
    const avgCapacityUtilization = capacityUtilization.length > 0 
      ? capacityUtilization.reduce((a, b) => a + b, 0) / capacityUtilization.length 
      : 0;
    
    // Idle vehicles (not used in last 30 days)
    const usedVehicleIds = new Set(recentDispatches.map(d => d.vehicle));
    const idleVehicles = vehicles?.filter(v => 
      v.status === 'active' && !usedVehicleIds.has(v.vehicle_id)
    ) || [];
    
    return {
      totalVehicles,
      activeVehicles,
      vehiclesUsed,
      utilizationRate,
      tripsPerVehicle,
      avgCapacityUtilization,
      idleVehicles: idleVehicles.length,
      idleVehicleList: idleVehicles
    };
  }, [vehicles, enhancedDispatchLogs]);

  // ====== COST BREAKDOWN ANALYSIS ======
  const costAnalysis = useMemo(() => {
    if (!maintenanceRecords || !fuelEntries || !tripAnalysis || !enhancedDispatchLogs) {
      return {
        maintenanceStats: {
          totalCost: 0,
          preventiveCost: 0,
          correctiveCost: 0,
          emergencyCost: 0,
          preventiveRatio: 0,
          avgDowntime: 0,
          totalEvents: 0,
          recentEvents: 0
        },
        maintenanceCostsByType: {},
        fuelCostsByVehicle: {},
        driverWageEfficiency: [],
        avgDriverWageEfficiency: 0,
        operatingCostPerKm: {}
      };
    }

    const maintenanceStats = getMaintenanceStats();
    
    // Maintenance costs by type
    const maintenanceCostsByType = maintenanceRecords.reduce((acc, record) => {
      const type = record.maintenance_type;
      acc[type] = (acc[type] || 0) + Number(record.cost);
      return acc;
    }, {} as Record<string, number>);
    
    // Fuel cost trends by vehicle
    const fuelCostsByVehicle = fuelEntries.reduce((acc, entry) => {
      if (!acc[entry.vehicle_id]) {
        acc[entry.vehicle_id] = {
          totalCost: 0,
          totalLiters: 0,
          entries: 0,
          avgPricePerLiter: 0
        };
      }
      acc[entry.vehicle_id].totalCost += Number(entry.total_fuel_cost);
      acc[entry.vehicle_id].totalLiters += Number(entry.fuel_quantity_liters);
      acc[entry.vehicle_id].entries += 1;
      return acc;
    }, {} as Record<string, any>);
    
    // Calculate avg price per liter for each vehicle
    Object.keys(fuelCostsByVehicle).forEach(vehicleId => {
      const data = fuelCostsByVehicle[vehicleId];
      data.avgPricePerLiter = data.totalLiters > 0 ? data.totalCost / data.totalLiters : 0;
    });
    
    // Driver wage efficiency (wage vs revenue generated)
    const driverWageEfficiency = enhancedDispatchLogs
      .filter(d => d.driver_wage && d.selling_price)
      .map(d => ({
        driver: d.driver,
        wage: Number(d.driver_wage),
        revenue: Number(d.selling_price),
        efficiency: Number(d.selling_price) / Number(d.driver_wage)
      }));
    
    const avgDriverWageEfficiency = driverWageEfficiency.length > 0
      ? driverWageEfficiency.reduce((sum, d) => sum + d.efficiency, 0) / driverWageEfficiency.length
      : 0;
    
    // Operating cost per km by vehicle
    const operatingCostPerKm = tripAnalysis.reduce((acc, trip) => {
      const dispatch = enhancedDispatchLogs.find(d => d.id === trip.dispatch_id);
      if (!dispatch?.vehicle) return acc;
      
      if (!acc[dispatch.vehicle]) {
        acc[dispatch.vehicle] = {
          totalCost: 0,
          totalKm: 0,
          trips: 0
        };
      }
      
      acc[dispatch.vehicle].totalCost += Number(trip.total_cost);
      acc[dispatch.vehicle].totalKm += Number(trip.distance_km);
      acc[dispatch.vehicle].trips += 1;
      
      return acc;
    }, {} as Record<string, any>);
    
    Object.keys(operatingCostPerKm).forEach(vehicleId => {
      const data = operatingCostPerKm[vehicleId];
      data.costPerKm = data.totalKm > 0 ? data.totalCost / data.totalKm : 0;
    });
    
    return {
      maintenanceStats,
      maintenanceCostsByType,
      fuelCostsByVehicle,
      driverWageEfficiency,
      avgDriverWageEfficiency,
      operatingCostPerKm
    };
  }, [maintenanceRecords, fuelEntries, tripAnalysis, enhancedDispatchLogs, getMaintenanceStats]);

  // ====== PERFORMANCE METRICS ======
  const performanceMetrics = useMemo(() => {
    if (!tripAnalysis || !enhancedDispatchLogs || !analytics.topPerformingVehicles) {
      return {
        marginDistribution: {
          excellent: 0,
          good: 0,
          fair: 0,
          poor: 0
        },
        routeEfficiency: [],
        vehicleRanking: [],
        costOutliers: []
      };
    }

    // Profit margin distribution
    const marginDistribution = {
      excellent: tripAnalysis.filter(t => Number(t.profit_margin) >= 30).length,
      good: tripAnalysis.filter(t => Number(t.profit_margin) >= 20 && Number(t.profit_margin) < 30).length,
      fair: tripAnalysis.filter(t => Number(t.profit_margin) >= 10 && Number(t.profit_margin) < 20).length,
      poor: tripAnalysis.filter(t => Number(t.profit_margin) < 10).length
    };
    
    // Route efficiency scores (based on cost per km and revenue per km)
    const routeEfficiency = tripAnalysis.map(trip => {
      const dispatch = enhancedDispatchLogs.find(d => d.id === trip.dispatch_id);
      const efficiencyScore = Number(trip.revenue_per_km) / Math.max(Number(trip.cost_per_km), 1);
      
      return {
        route: dispatch?.destination || 'Unknown',
        distance: Number(trip.distance_km),
        costPerKm: Number(trip.cost_per_km),
        revenuePerKm: Number(trip.revenue_per_km),
        efficiencyScore,
        profitMargin: Number(trip.profit_margin)
      };
    }).sort((a, b) => b.efficiencyScore - a.efficiencyScore);
    
    // Vehicle profitability ranking from topPerformingVehicles
    const vehicleRanking = (analytics.topPerformingVehicles || [])
      .map((v: any, index: number) => ({
        vehicle: v.vehicle,
        totalProfit: v.profit,
        margin: v.margin,
        trips: v.trips,
        rank: index + 1
      }));
    
    // Cost outlier detection (trips with costs > 1.5x average)
    const avgCostPerTrip = analytics.totalCost / analytics.totalTrips;
    const costOutliers = tripAnalysis
      .filter(trip => Number(trip.total_cost) > avgCostPerTrip * 1.5)
      .map(trip => {
        const dispatch = enhancedDispatchLogs.find(d => d.id === trip.dispatch_id);
        return {
          dispatchId: trip.dispatch_id,
          vehicle: dispatch?.vehicle,
          route: dispatch?.destination,
          cost: Number(trip.total_cost),
          avgCost: avgCostPerTrip,
          deviation: ((Number(trip.total_cost) - avgCostPerTrip) / avgCostPerTrip) * 100
        };
      })
      .sort((a, b) => b.deviation - a.deviation);
    
    return {
      marginDistribution,
      routeEfficiency: routeEfficiency.slice(0, 10),
      vehicleRanking: vehicleRanking.slice(0, 10),
      costOutliers: costOutliers.slice(0, 10)
    };
  }, [tripAnalysis, enhancedDispatchLogs, analytics]);

  // ====== PREDICTIVE INDICATORS ======
  const predictiveIndicators = useMemo(() => {
    if (!fuelEntries || !enhancedDispatchLogs || !vehicleOperatingCosts || !vehicles) {
      return {
        upcomingMaintenance: 0,
        overdueMaintenance: 0,
        upcomingMaintenanceList: [],
        overdueMaintenanceList: [],
        fuelPriceVolatility: 0,
        avgFuelPrice: 0,
        fuelPriceTrend: [],
        tripsByMonth: {},
        vehicleDepreciation: []
      };
    }

    // Maintenance due dates approaching (next 30 days)
    const upcomingMaintenance = getUpcomingMaintenance();
    const overdueMaintenance = getOverdueMaintenance();
    
    // Fuel price volatility (std deviation)
    const fuelPrices = fuelEntries.map(f => Number(f.fuel_price_per_liter));
    const avgFuelPrice = fuelPrices.length > 0 
      ? fuelPrices.reduce((a, b) => a + b, 0) / fuelPrices.length 
      : 0;
    const fuelPriceStdDev = fuelPrices.length > 0
      ? Math.sqrt(fuelPrices.reduce((sq, n) => sq + Math.pow(n - avgFuelPrice, 2), 0) / fuelPrices.length)
      : 0;
    const fuelPriceVolatility = avgFuelPrice > 0 ? (fuelPriceStdDev / avgFuelPrice) * 100 : 0;
    
    // Fuel price trend (last 90 days)
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    const recentFuelEntries = fuelEntries
      .filter(f => new Date(f.fueling_date) >= ninetyDaysAgo)
      .sort((a, b) => new Date(a.fueling_date).getTime() - new Date(b.fueling_date).getTime());
    
    const fuelPriceTrend = recentFuelEntries.map(f => ({
      date: new Date(f.fueling_date).toLocaleDateString(),
      price: Number(f.fuel_price_per_liter)
    }));
    
    // Seasonal demand patterns (trips by month)
    const tripsByMonth = enhancedDispatchLogs.reduce((acc, dispatch) => {
      const month = new Date(dispatch.dispatch_time).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      acc[month] = (acc[month] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    // Vehicle depreciation tracking
    const vehicleDepreciation = vehicleOperatingCosts.map(voc => {
      const vehicle = vehicles?.find(v => v.id === voc.vehicle_id);
      const tripsForVehicle = enhancedDispatchLogs.filter(d => d.vehicle === vehicle?.vehicle_id);
      const totalKm = tripsForVehicle.reduce((sum, d) => sum + Number(d.distance_km || 0), 0);
      const totalDepreciation = totalKm * Number(voc.depreciation_per_km);
      
      return {
        vehicleId: vehicle?.vehicle_id || voc.vehicle_id,
        depreciationPerKm: Number(voc.depreciation_per_km),
        totalKm,
        totalDepreciation,
        monthlyDepreciation: totalDepreciation / Math.max(tripsForVehicle.length, 1)
      };
    });
    
    return {
      upcomingMaintenance: upcomingMaintenance.length,
      overdueMaintenance: overdueMaintenance.length,
      upcomingMaintenanceList: upcomingMaintenance,
      overdueMaintenanceList: overdueMaintenance,
      fuelPriceVolatility,
      avgFuelPrice,
      fuelPriceTrend,
      tripsByMonth,
      vehicleDepreciation
    };
  }, [fuelEntries, enhancedDispatchLogs, vehicleOperatingCosts, vehicles, getUpcomingMaintenance, getOverdueMaintenance]);

  const exportReport = () => {
    const workbook = XLSX.utils.book_new();
    const currentDate = new Date().toLocaleDateString('en-IN');

    // 1. Executive Summary Sheet with Enhanced Formatting
    const summaryData = [
      ['PROFITABILITY REPORT - EXECUTIVE SUMMARY'],
      ['Generated on:', currentDate],
      ['Report Period:', 'Complete Historical Data'],
      [''],
      ['KEY PERFORMANCE INDICATORS'],
      ['Metric', 'Value', 'Status', 'Target', 'Performance'],
      ['Total Revenue', `₹${analytics.totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, '', '', ''],
      ['Total Cost', `₹${analytics.totalCost.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, '', '', ''],
      ['Total Profit', `₹${analytics.totalProfit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, analytics.totalProfit > 0 ? 'Profitable' : 'Loss', '', analytics.totalProfit > 0 ? '✓ Positive' : '✗ Negative'],
      ['Average Margin', `${analytics.averageMargin.toFixed(2)}%`, analytics.averageMargin > 20 ? 'Excellent' : analytics.averageMargin > 10 ? 'Good' : 'Needs Improvement', '20%', analytics.averageMargin > 20 ? '✓ Above Target' : analytics.averageMargin > 10 ? '~ Near Target' : '✗ Below Target'],
      ['Total Trips Analyzed', analytics.totalTrips, '', '', ''],
      ['Profitable Trips', analytics.profitableTrips, `${analytics.totalTrips > 0 ? ((analytics.profitableTrips / analytics.totalTrips) * 100).toFixed(1) : 0}%`, '90%', analytics.totalTrips > 0 && (analytics.profitableTrips / analytics.totalTrips) >= 0.9 ? '✓ Excellent' : '~ Can Improve'],
      ['Unprofitable Trips', analytics.totalTrips - analytics.profitableTrips, `${analytics.totalTrips > 0 ? (((analytics.totalTrips - analytics.profitableTrips) / analytics.totalTrips) * 100).toFixed(1) : 0}%`, '<10%', analytics.totalTrips > 0 && ((analytics.totalTrips - analytics.profitableTrips) / analytics.totalTrips) <= 0.1 ? '✓ Excellent' : '✗ Review Required'],
      ['Average Revenue per Trip', `₹${analytics.averageRevenuePerTrip?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || 0}`, '', '', ''],
      ['Average Cost per Trip', `₹${analytics.totalTrips > 0 ? (analytics.totalCost / analytics.totalTrips).toLocaleString('en-IN', { minimumFractionDigits: 2 }) : 0}`, '', '', ''],
      ['Average Profit per Trip', `₹${analytics.totalTrips > 0 ? (analytics.totalProfit / analytics.totalTrips).toLocaleString('en-IN', { minimumFractionDigits: 2 }) : 0}`, '', '', ''],
      [''],
      ['DATA QUALITY METRICS'],
      ['Metric', 'Value', 'Status'],
      ['Dispatches Analyzed', analytics.totalTrips, ''],
      ['Pending Analysis', analytics.dispatchesWithoutAnalysis || 0, analytics.dispatchesWithoutAnalysis > 0 ? 'Action Required' : '✓ Up to Date'],
      ['Data Completeness', `${analytics.totalTrips > 0 ? Math.round(((analytics.totalTrips - (analytics.dispatchesWithoutAnalysis || 0)) / analytics.totalTrips) * 100) : 0}%`, analytics.dispatchesWithoutAnalysis === 0 ? '✓ Complete' : '⚠ Incomplete']
    ];
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
    summarySheet['!cols'] = [{ wch: 30 }, { wch: 25 }, { wch: 20 }, { wch: 15 }, { wch: 20 }];
    
    // Add styling to header rows
    summarySheet['!rows'] = [
      { hpt: 25 }, // Title row height
      { hpt: 18 }, // Generated on row
      { hpt: 18 }, // Period row
      { hpt: 5 },  // Empty row
      { hpt: 20 }  // Section header
    ];
    
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Executive Summary');

    // 2. Detailed Trip Analysis Sheet with Performance Metrics
    const tripDetailsData = [
      ['DETAILED TRIP PROFITABILITY ANALYSIS'],
      ['Total Trips Analyzed:', analytics.totalTrips, '', 'Profitable Trips:', analytics.profitableTrips, '', 'Unprofitable:', analytics.totalTrips - analytics.profitableTrips],
      [''],
      ['Dispatch ID', 'Vehicle', 'Route', 'Distance\n(km)', 'Duration\n(hrs)', 'Revenue\n(₹)', 'Total Cost\n(₹)', 'Gross Profit\n(₹)', 'Profit\nMargin %', 'Cost per\nkm (₹)', 'Revenue per\nkm (₹)', 'Profitable\n(Y/N)', 'Efficiency\nRating', 'Status']
    ];
    
    tripAnalysis.forEach(trip => {
      const dispatch = enhancedDispatchLogs.find(d => d.id === trip.dispatch_id);
      const profitMargin = Number(trip.profit_margin || 0);
      const efficiencyRating = profitMargin > 30 ? 'Excellent' : profitMargin > 20 ? 'Very Good' : profitMargin > 10 ? 'Good' : profitMargin > 0 ? 'Fair' : 'Poor';
      
      tripDetailsData.push([
        trip.dispatch_id || '',
        dispatch?.vehicle || 'N/A',
        dispatch?.destination || 'N/A',
        Number(trip.distance_km || 0).toFixed(2),
        Number(trip.duration_hours || 0).toFixed(2),
        Number(trip.total_revenue || 0).toFixed(2),
        Number(trip.total_cost || 0).toFixed(2),
        Number(trip.gross_profit || 0).toFixed(2),
        profitMargin.toFixed(2),
        Number(trip.cost_per_km || 0).toFixed(2),
        Number(trip.revenue_per_km || 0).toFixed(2),
        trip.is_profitable ? 'Yes' : 'No',
        efficiencyRating,
        trip.analysis_status || 'completed'
      ]);
    });
    
    // Add summary row
    tripDetailsData.push(['']);
    tripDetailsData.push([
      'TOTALS',
      '',
      '',
      tripAnalysis.reduce((sum, t) => sum + Number(t.distance_km || 0), 0).toFixed(2),
      tripAnalysis.reduce((sum, t) => sum + Number(t.duration_hours || 0), 0).toFixed(2),
      analytics.totalRevenue.toFixed(2),
      analytics.totalCost.toFixed(2),
      analytics.totalProfit.toFixed(2),
      analytics.averageMargin.toFixed(2),
      '',
      '',
      '',
      '',
      ''
    ]);
    
    const tripDetailsSheet = XLSX.utils.aoa_to_sheet(tripDetailsData);
    tripDetailsSheet['!cols'] = [
      { wch: 18 }, // Dispatch ID
      { wch: 15 }, // Vehicle
      { wch: 30 }, // Route
      { wch: 12 }, // Distance
      { wch: 12 }, // Duration
      { wch: 16 }, // Revenue
      { wch: 16 }, // Total Cost
      { wch: 16 }, // Gross Profit
      { wch: 12 }, // Profit Margin
      { wch: 12 }, // Cost per km
      { wch: 14 }, // Revenue per km
      { wch: 12 }, // Profitable
      { wch: 14 }, // Efficiency
      { wch: 15 }  // Status
    ];
    XLSX.utils.book_append_sheet(workbook, tripDetailsSheet, 'Trip Details');

    // 3. Vehicle Performance Sheet
    const vehicleData = [
      ['Vehicle Performance Analysis'],
      [''],
      ['Rank', 'Vehicle ID', 'Total Trips', 'Total Revenue', 'Total Profit', 'Profit Margin %', 'Avg Revenue/Trip', 'Avg Cost/Trip', 'Profitable Trips', 'Profitability Rate %', 'Performance Rating']
    ];
    
    analytics.topPerformingVehicles.forEach((vehicle: any, index: number) => {
      const rating = vehicle.margin > 30 ? 'Excellent' : vehicle.margin > 20 ? 'Very Good' : vehicle.margin > 10 ? 'Good' : 'Needs Improvement';
      vehicleData.push([
        index + 1,
        vehicle.vehicle,
        vehicle.trips,
        `₹${vehicle.revenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
        `₹${vehicle.profit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
        `${vehicle.margin.toFixed(2)}%`,
        `₹${vehicle.avgRevenuePerTrip?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || 0}`,
        `₹${vehicle.avgCostPerTrip?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || 0}`,
        vehicle.profitableTrips,
        `${vehicle.profitabilityRate?.toFixed(1) || 0}%`,
        rating
      ]);
    });
    const vehicleSheet = XLSX.utils.aoa_to_sheet(vehicleData);
    vehicleSheet['!cols'] = [
      { wch: 8 },  // Rank
      { wch: 18 }, // Vehicle ID
      { wch: 12 }, // Total Trips
      { wch: 20 }, // Total Revenue
      { wch: 20 }, // Total Profit
      { wch: 18 }, // Profit Margin
      { wch: 20 }, // Avg Revenue/Trip
      { wch: 20 }, // Avg Cost/Trip
      { wch: 18 }, // Profitable Trips
      { wch: 20 }, // Profitability Rate
      { wch: 20 }  // Performance Rating
    ];
    XLSX.utils.book_append_sheet(workbook, vehicleSheet, 'Vehicle Performance');

    // 4. Cost Breakdown Sheet
    const costData = [
      ['Cost Breakdown Analysis'],
      [''],
      ['Cost Category', 'Amount', 'Percentage of Total', 'Average per Trip']
    ];
    
    const totalCostBreakdown = Object.values(analytics.costBreakdown).reduce((sum: number, cost: any) => sum + Number(cost), 0);
    Object.entries(analytics.costBreakdown).forEach(([category, amount]: [string, any]) => {
      const percentage = totalCostBreakdown > 0 ? (Number(amount) / totalCostBreakdown * 100).toFixed(2) : '0.00';
      const avgPerTrip = analytics.totalTrips > 0 ? Number(amount) / analytics.totalTrips : 0;
      costData.push([
        category.charAt(0).toUpperCase() + category.slice(1),
        `₹${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
        `${percentage}%`,
        `₹${avgPerTrip.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
      ]);
    });
    costData.push(['', '', '', '']);
    costData.push(['Total Costs', `₹${totalCostBreakdown.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, '100.00%', `₹${analytics.totalTrips > 0 ? (totalCostBreakdown / analytics.totalTrips).toLocaleString('en-IN', { minimumFractionDigits: 2 }) : 0}`]);
    const costSheet = XLSX.utils.aoa_to_sheet(costData);
    costSheet['!cols'] = [
      { wch: 20 }, // Cost Category
      { wch: 20 }, // Amount
      { wch: 22 }, // Percentage of Total
      { wch: 22 }  // Average per Trip
    ];
    XLSX.utils.book_append_sheet(workbook, costSheet, 'Cost Breakdown');

    // 5. All Dispatch Logs Sheet (Enhanced Details)
    const dispatchData = [
      ['Complete Dispatch Log Details'],
      [''],
      ['Dispatch ID', 'Date', 'Vehicle', 'Driver', 'Destination', 'Customer', 'Chemical', 'Quantity', 'Selling Price', 'Driver Wage', 'Toll Charges', 'Loading Cost', 'Has Analysis', 'Profitability Status']
    ];
    
    enhancedDispatchLogs.forEach(dispatch => {
      const hasAnalysis = tripAnalysis.some(t => t.dispatch_id === dispatch.id);
      const analysis = tripAnalysis.find(t => t.dispatch_id === dispatch.id);
      const profitStatus = hasAnalysis ? (analysis?.is_profitable ? 'Profitable' : 'Loss') : 'Pending Analysis';
      
      dispatchData.push([
        dispatch.id || '',
        dispatch.dispatch_time ? new Date(dispatch.dispatch_time).toLocaleDateString('en-IN') : 'N/A',
        dispatch.vehicle || 'N/A',
        dispatch.driver || 'N/A',
        dispatch.destination || 'N/A',
        dispatch.customer || 'N/A',
        dispatch.chemical_name || 'N/A',
        `${dispatch.quantity || 0} ${dispatch.unit || ''}`,
        `₹${Number(dispatch.selling_price || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
        `₹${Number(dispatch.driver_wage || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
        `₹${Number(dispatch.toll_charges || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
        `₹${Number(dispatch.loading_unloading_cost || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
        hasAnalysis ? 'Yes' : 'No',
        profitStatus
      ]);
    });
    const dispatchSheet = XLSX.utils.aoa_to_sheet(dispatchData);
    dispatchSheet['!cols'] = [
      { wch: 15 }, // Dispatch ID
      { wch: 15 }, // Date
      { wch: 18 }, // Vehicle
      { wch: 20 }, // Driver
      { wch: 30 }, // Destination
      { wch: 25 }, // Customer
      { wch: 25 }, // Chemical
      { wch: 15 }, // Quantity
      { wch: 18 }, // Selling Price
      { wch: 18 }, // Driver Wage
      { wch: 18 }, // Toll Charges
      { wch: 18 }, // Loading Cost
      { wch: 15 }, // Has Analysis
      { wch: 20 }  // Profitability Status
    ];
    XLSX.utils.book_append_sheet(workbook, dispatchSheet, 'Complete Dispatch Log');

    // Generate and download the Excel file
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profitability-report-${new Date().toISOString().split('T')[0]}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header with Action Buttons */}
      {!hideHeader && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-gradient-to-r from-primary/5 via-primary/3 to-background rounded-lg border">
          <div>
            <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              Trip Profitability Dashboard
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {loading ? (
                <span className="flex items-center gap-2">
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  Loading data...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <BarChart3 className="w-3 h-3" />
                  Showing {analytics.totalTrips} trips
                </span>
              )}
              {analytics.dispatchesWithoutAnalysis > 0 && (
                <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning/10 text-warning text-xs">
                  <AlertTriangle className="w-3 h-3" />
                  {analytics.dispatchesWithoutAnalysis} dispatch(es) need analysis
                </span>
              )}
            </p>
          </div>
          <div className="flex gap-2">
            {analytics.dispatchesWithoutAnalysis > 0 && (
              <Button 
                onClick={handleBulkCalculate} 
                disabled={isCalculating || loading}
                variant="default"
                className="shadow-md"
              >
                <Calculator className="w-4 h-4 mr-2" />
                {isCalculating ? 'Calculating...' : 'Calculate All'}
              </Button>
            )}
          </div>
        </div>
      )}
      
      {hideHeader && (
        <div className="flex justify-end gap-2">
          {analytics.dispatchesWithoutAnalysis > 0 && (
            <Button 
              onClick={handleBulkCalculate} 
              disabled={isCalculating || loading}
              variant="default"
              className="shadow-md"
            >
              <Calculator className="w-4 h-4 mr-2" />
              {isCalculating ? 'Calculating...' : 'Calculate All'}
            </Button>
          )}
        </div>
      )}
      
      {/* Data Health Indicator */}
      {!loading && (
        <Card className={`border-l-4 shadow-md hover:shadow-lg transition-all duration-200 ${
          analytics.dispatchesWithoutAnalysis === 0 
            ? 'border-l-chart-success bg-gradient-to-r from-chart-success/5 to-transparent' 
            : 'border-l-chart-warning bg-gradient-to-r from-chart-warning/5 to-transparent'
        }`}>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-6">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-lg ring-2 ${
                  analytics.dispatchesWithoutAnalysis === 0 
                    ? 'bg-gradient-to-br from-emerald-500 via-green-600 to-emerald-600 ring-emerald-500/30' 
                    : 'bg-gradient-to-br from-amber-500 via-orange-600 to-amber-600 ring-amber-500/30'
                }`}>
                  {analytics.dispatchesWithoutAnalysis === 0 ? (
                    <CheckCircle className="w-6 h-6 text-white" />
                  ) : (
                    <AlertTriangle className="w-6 h-6 text-white" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-lg">Data Health Status</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {analytics.dispatchesWithoutAnalysis === 0 
                      ? '✓ All dispatches have profitability analysis' 
                      : `⚠ ${analytics.dispatchesWithoutAnalysis} dispatch(es) pending calculation`}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                  Data Completeness
                </p>
                <p className={`text-4xl font-bold tabular-nums ${
                  analytics.totalTrips > 0 && ((analytics.totalTrips - (analytics.dispatchesWithoutAnalysis || 0)) / analytics.totalTrips) === 1
                    ? 'text-chart-success'
                    : 'text-chart-warning'
                }`}>
                  {analytics.totalTrips > 0 
                    ? Math.round(((analytics.totalTrips - (analytics.dispatchesWithoutAnalysis || 0)) / analytics.totalTrips) * 100)
                    : 0}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {loading && (
        <Card>
          <CardContent className="p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Loading profitability data...</p>
          </CardContent>
        </Card>
      )}

      {/* Key Metrics */}
      {!loading && analytics.totalTrips === 0 && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <p className="font-medium mb-2">No profitability data available</p>
            <p className="text-sm">
              To see profitability insights, you need dispatch logs with selling prices and trip details. 
              Add dispatches with pricing information to start tracking profitability.
            </p>
          </AlertDescription>
        </Alert>
      )}

      {!loading && analytics.totalTrips > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Revenue - Blue/Info Colors */}
          <Card className="relative overflow-hidden hover:shadow-xl transition-all duration-300 border-t-4 border-t-blue-500 group">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-blue-400/5 to-transparent" />
            <CardContent className="p-6 relative">
              <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Total Revenue
                  </p>
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg ring-2 ring-blue-500/20 shrink-0">
                    <DollarSign className="w-5 h-5 text-white" />
                  </div>
                </div>
                <div className="space-y-2 flex flex-col items-center text-center px-2">
                  <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 tabular-nums leading-tight whitespace-nowrap overflow-hidden text-ellipsis">
                    {formatCurrency(analytics.totalRevenue)}
                  </p>
                  <p className="text-xs text-muted-foreground whitespace-nowrap">
                    Avg: {formatCurrency(analytics.averageRevenuePerTrip || 0, true)}/trip
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Total Profit - Green/Red Based on Value */}
          <Card className={`relative overflow-hidden hover:shadow-xl transition-all duration-300 border-t-4 group ${
            analytics.totalProfit >= 0 
              ? 'border-t-emerald-500' 
              : 'border-t-red-500'
          }`}>
            <div className={`absolute inset-0 bg-gradient-to-br ${
              analytics.totalProfit >= 0 
                ? 'from-emerald-500/10 via-emerald-400/5 to-transparent' 
                : 'from-red-500/10 via-red-400/5 to-transparent'
            }`} />
            <CardContent className="p-6 relative">
              <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Total Profit
                  </p>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-lg ring-2 shrink-0 ${
                    analytics.totalProfit >= 0 
                      ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 ring-emerald-500/20' 
                      : 'bg-gradient-to-br from-red-500 to-red-600 ring-red-500/20'
                  }`}>
                    {analytics.totalProfit >= 0 ? (
                      <TrendingUp className="w-5 h-5 text-white" />
                    ) : (
                      <TrendingDown className="w-5 h-5 text-white" />
                    )}
                  </div>
                </div>
                <div className="space-y-2 flex flex-col items-center text-center px-2">
                  <p className={`text-3xl font-bold tabular-nums leading-tight whitespace-nowrap overflow-hidden text-ellipsis ${
                    analytics.totalProfit >= 0 
                      ? 'text-emerald-600 dark:text-emerald-400' 
                      : 'text-red-600 dark:text-red-400'
                  }`}>
                    {formatCurrency(analytics.totalProfit)}
                  </p>
                  <p className="text-xs text-muted-foreground whitespace-nowrap">
                    Cost: {formatCurrency(analytics.totalCost, true)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Avg Margin - Color Coded by Performance */}
          <Card className={`relative overflow-hidden hover:shadow-xl transition-all duration-300 border-t-4 group ${
            analytics.averageMargin >= 25 ? 'border-t-emerald-500' : 
            analytics.averageMargin >= 15 ? 'border-t-amber-500' : 
            'border-t-red-500'
          }`}>
            <div className={`absolute inset-0 bg-gradient-to-br ${
              analytics.averageMargin >= 25 ? 'from-emerald-500/10 via-emerald-400/5 to-transparent' : 
              analytics.averageMargin >= 15 ? 'from-amber-500/10 via-amber-400/5 to-transparent' : 
              'from-red-500/10 via-red-400/5 to-transparent'
            }`} />
            <CardContent className="p-6 relative">
              <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Avg Margin
                  </p>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-lg ring-2 shrink-0 ${
                    analytics.averageMargin >= 25 ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 ring-emerald-500/20' : 
                    analytics.averageMargin >= 15 ? 'bg-gradient-to-br from-amber-500 to-amber-600 ring-amber-500/20' : 
                    'bg-gradient-to-br from-red-500 to-red-600 ring-red-500/20'
                  }`}>
                    <BarChart3 className="w-5 h-5 text-white" />
                  </div>
                </div>
                <div className="space-y-2">
                  <p className={`text-3xl font-bold tabular-nums leading-tight whitespace-nowrap ${
                    analytics.averageMargin >= 25 ? 'text-emerald-600 dark:text-emerald-400' : 
                    analytics.averageMargin >= 15 ? 'text-amber-600 dark:text-amber-400' : 
                    'text-red-600 dark:text-red-400'
                  }`}>
                    {analytics.averageMargin.toFixed(1)}%
                  </p>
                  <p className={`text-xs font-medium ${
                    analytics.averageMargin >= 25 ? 'text-emerald-600 dark:text-emerald-400' : 
                    analytics.averageMargin >= 15 ? 'text-amber-600 dark:text-amber-400' : 
                    'text-red-600 dark:text-red-400'
                  }`}>
                    {analytics.averageMargin >= 25 ? '🎯 Excellent' : analytics.averageMargin >= 15 ? '👍 Good' : '⚠️ Needs Work'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Profitable Trips - Purple/Success Colors */}
          <Card className="relative overflow-hidden hover:shadow-xl transition-all duration-300 border-t-4 border-t-purple-500 group">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-purple-400/5 to-transparent" />
            <CardContent className="p-6 relative">
              <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Profitable Trips
                  </p>
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-lg ring-2 ring-purple-500/20 shrink-0">
                    <Truck className="w-5 h-5 text-white" />
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-3xl font-bold text-purple-600 dark:text-purple-400 tabular-nums leading-tight whitespace-nowrap">
                    {analytics.profitableTrips}/{analytics.totalTrips}
                  </p>
                  <p className={`text-xs font-medium ${
                    analytics.totalTrips > 0 && (analytics.profitableTrips / analytics.totalTrips) >= 0.8
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}>
                    {analytics.totalTrips > 0 ? ((analytics.profitableTrips / analytics.totalTrips) * 100).toFixed(1) : 0}% success rate
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Vehicle Performance */}
      <Card className="shadow-lg border-t-4 border-t-indigo-500">
        <CardHeader className="bg-gradient-to-r from-indigo-500/10 via-blue-500/5 to-transparent border-b">
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 via-blue-600 to-indigo-600 flex items-center justify-center shadow-lg ring-2 ring-indigo-500/30">
                <Truck className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold text-foreground">Top Performing Vehicles</span>
            </div>
            <Button variant="default" size="sm" onClick={exportReport} className="shadow-md">
              <Download className="w-4 h-4 mr-2" />
              Export Detailed Report
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          {analytics.topPerformingVehicles.length > 0 ? (
            <div className="space-y-4">
              {analytics.topPerformingVehicles.map((vehicle: any, index) => {
                const profitabilityRate = vehicle.profitabilityRate || 0;
                const isHighProfit = vehicle.margin > 25;
                const isMediumProfit = vehicle.margin > 15 && vehicle.margin <= 25;
                const isLowProfit = vehicle.margin <= 15;
                
                return (
                  <div 
                    key={vehicle.vehicle} 
                    className={`group relative overflow-hidden rounded-xl border-2 p-5 hover:shadow-xl transition-all duration-300 ${
                      isHighProfit ? 'border-emerald-200 bg-gradient-to-r from-emerald-50/50 via-background to-emerald-50/30 dark:border-emerald-800/50 dark:from-emerald-950/20 dark:to-emerald-950/10' :
                      isMediumProfit ? 'border-amber-200 bg-gradient-to-r from-amber-50/50 via-background to-amber-50/30 dark:border-amber-800/50 dark:from-amber-950/20 dark:to-amber-950/10' :
                      'border-red-200 bg-gradient-to-r from-red-50/50 via-background to-red-50/30 dark:border-red-800/50 dark:from-red-950/20 dark:to-red-950/10'
                    }`}
                  >
                    {/* Animated gradient overlay on hover */}
                    <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${
                      isHighProfit ? 'bg-gradient-to-r from-emerald-100/20 via-transparent to-emerald-100/20' :
                      isMediumProfit ? 'bg-gradient-to-r from-amber-100/20 via-transparent to-amber-100/20' :
                      'bg-gradient-to-r from-red-100/20 via-transparent to-red-100/20'
                    }`} />
                    
                    <div className="relative flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        {/* Vehicle rank badge */}
                        <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold shadow-lg text-xl transition-transform group-hover:scale-110 ${
                          index === 0 ? 'bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600 ring-2 ring-yellow-300' : 
                          index === 1 ? 'bg-gradient-to-br from-gray-300 via-gray-400 to-gray-500 ring-2 ring-gray-300' : 
                          index === 2 ? 'bg-gradient-to-br from-orange-400 via-orange-500 to-orange-600 ring-2 ring-orange-300' :
                          'bg-gradient-to-br from-blue-400 via-blue-500 to-blue-600 ring-2 ring-blue-300'
                        }`}>
                          {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : index + 1}
                        </div>
                        
                        <div>
                          <p className="font-bold text-lg text-foreground">{vehicle.vehicle}</p>
                          <div className="flex items-center gap-3 mt-1.5">
                            <Badge 
                              variant="outline" 
                              className="text-xs font-semibold bg-primary/10 border-primary/30 text-primary"
                            >
                              {vehicle.trips} trips
                            </Badge>
                            <Badge 
                              className={`text-xs font-bold border-0 shadow-sm ${
                                isHighProfit ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white' : 
                                isMediumProfit ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-white' : 
                                'bg-gradient-to-r from-red-500 to-red-600 text-white'
                              }`}
                            >
                              {vehicle.margin.toFixed(1)}% margin
                            </Badge>
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        {/* Profit amount with dynamic color */}
                        <p className={`text-3xl font-bold tabular-nums leading-none mb-2 ${
                          vehicle.profit > 50000 ? 'text-emerald-600 dark:text-emerald-400' :
                          vehicle.profit > 30000 ? 'text-green-600 dark:text-green-400' :
                          vehicle.profit > 0 ? 'text-amber-600 dark:text-amber-400' : 
                          'text-red-600 dark:text-red-400'
                        }`}>
                          ₹{Math.round(vehicle.profit).toLocaleString('en-IN')}
                        </p>
                        
                        {/* Profitability indicator */}
                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold mb-1.5 ${
                          profitabilityRate === 100 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' :
                          profitabilityRate >= 80 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' :
                          profitabilityRate >= 50 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' :
                          'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                        }`}>
                          {vehicle.profitableTrips}/{vehicle.trips} profitable ({profitabilityRate.toFixed(0)}%)
                          {profitabilityRate === 100 ? ' ✨' : ''}
                        </div>
                        
                        <p className="text-sm text-muted-foreground font-medium">
                          Avg: ₹{Math.round(vehicle.avgRevenuePerTrip || 0).toLocaleString('en-IN')}/trip
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <Truck className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground">No vehicle performance data available</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ====== NEW COMPREHENSIVE ANALYTICS SECTIONS ====== */}
      
      {/* Fleet Utilization Metrics */}
      {!loading && analytics.totalTrips > 0 && (
        <Card className="shadow-lg border-t-4 border-t-cyan-500">
          <CardHeader className="bg-gradient-to-r from-cyan-500/10 via-blue-500/5 to-transparent border-b">
            <CardTitle className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg ring-2 ring-cyan-500/30">
                <Truck className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold">Fleet Utilization Metrics</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <Card className="bg-gradient-to-br from-cyan-50 to-white dark:from-cyan-950/20 dark:to-background border-cyan-200 dark:border-cyan-800/50">
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground mb-1">Fleet Usage Rate</p>
                  <p className="text-3xl font-bold text-cyan-600 dark:text-cyan-400">
                    {fleetMetrics.utilizationRate.toFixed(1)}%
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {fleetMetrics.vehiclesUsed}/{fleetMetrics.totalVehicles} vehicles active
                  </p>
                </CardContent>
              </Card>
              
              <Card className="bg-gradient-to-br from-blue-50 to-white dark:from-blue-950/20 dark:to-background border-blue-200 dark:border-blue-800/50">
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground mb-1">Avg Trips/Vehicle</p>
                  <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                    {fleetMetrics.tripsPerVehicle.toFixed(1)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">Per month</p>
                </CardContent>
              </Card>
              
              <Card className="bg-gradient-to-br from-teal-50 to-white dark:from-teal-950/20 dark:to-background border-teal-200 dark:border-teal-800/50">
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground mb-1">Capacity Utilization</p>
                  <p className="text-3xl font-bold text-teal-600 dark:text-teal-400">
                    {fleetMetrics.avgCapacityUtilization.toFixed(1)}%
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">Avg load per trip</p>
                </CardContent>
              </Card>
              
              <Card className={`bg-gradient-to-br border-2 ${
                fleetMetrics.idleVehicles > 0 
                  ? 'from-red-50 to-white dark:from-red-950/20 dark:to-background border-red-300 dark:border-red-800/50' 
                  : 'from-emerald-50 to-white dark:from-emerald-950/20 dark:to-background border-emerald-300 dark:border-emerald-800/50'
              }`}>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground mb-1">Idle Vehicles</p>
                  <p className={`text-3xl font-bold ${
                    fleetMetrics.idleVehicles > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
                  }`}>
                    {fleetMetrics.idleVehicles}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {fleetMetrics.idleVehicles > 0 ? 'Opportunity for more trips' : 'All vehicles active'}
                  </p>
                </CardContent>
              </Card>
            </div>
            
            {fleetMetrics.idleVehicles > 0 && fleetMetrics.idleVehicleList.length > 0 && (
              <Alert className="bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/50">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <AlertDescription>
                  <p className="font-semibold text-amber-900 dark:text-amber-100 mb-2">Idle Vehicles Detected</p>
                  <p className="text-sm text-amber-800 dark:text-amber-200 mb-2">
                    The following vehicles haven't been used in the last 30 days:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {fleetMetrics.idleVehicleList.slice(0, 10).map((v: any) => (
                      <Badge key={v.id} variant="outline" className="bg-white dark:bg-background">
                        {v.vehicle_id}
                      </Badge>
                    ))}
                  </div>
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Cost Breakdown Analysis */}
      {!loading && analytics.totalTrips > 0 && (
        <Card className="shadow-lg border-t-4 border-t-orange-500">
          <CardHeader className="bg-gradient-to-r from-orange-500/10 via-red-500/5 to-transparent border-b">
            <CardTitle className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center shadow-lg ring-2 ring-orange-500/30">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold">Cost Breakdown Analysis</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <Tabs defaultValue="maintenance" className="w-full">
              <TabsList className="grid w-full grid-cols-4 mb-4">
                <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
                <TabsTrigger value="fuel">Fuel Costs</TabsTrigger>
                <TabsTrigger value="driver">Driver Efficiency</TabsTrigger>
                <TabsTrigger value="operating">Operating Cost/Km</TabsTrigger>
              </TabsList>
              
              <TabsContent value="maintenance">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-semibold mb-4">Maintenance Cost Summary</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center p-3 bg-gradient-to-r from-emerald-50 to-white dark:from-emerald-950/20 dark:to-background rounded-lg border border-emerald-200 dark:border-emerald-800/50">
                        <span className="text-sm font-medium">Total Maintenance</span>
                        <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                          ₹{costAnalysis.maintenanceStats.totalCost.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-gradient-to-r from-blue-50 to-white dark:from-blue-950/20 dark:to-background rounded-lg border border-blue-200 dark:border-blue-800/50">
                        <span className="text-sm font-medium">Preventive</span>
                        <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
                          ₹{costAnalysis.maintenanceStats.preventiveCost.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-gradient-to-r from-amber-50 to-white dark:from-amber-950/20 dark:to-background rounded-lg border border-amber-200 dark:border-amber-800/50">
                        <span className="text-sm font-medium">Corrective</span>
                        <span className="text-lg font-bold text-amber-600 dark:text-amber-400">
                          ₹{costAnalysis.maintenanceStats.correctiveCost.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-gradient-to-r from-red-50 to-white dark:from-red-950/20 dark:to-background rounded-lg border border-red-200 dark:border-red-800/50">
                        <span className="text-sm font-medium">Emergency</span>
                        <span className="text-lg font-bold text-red-600 dark:text-red-400">
                          ₹{costAnalysis.maintenanceStats.emergencyCost.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-4">Maintenance Metrics</h4>
                    <div className="space-y-3">
                      <Card className="bg-gradient-to-br from-purple-50 to-white dark:from-purple-950/20 dark:to-background border-purple-200 dark:border-purple-800/50">
                        <CardContent className="p-4">
                          <p className="text-sm text-muted-foreground mb-1">Total Events</p>
                          <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">
                            {costAnalysis.maintenanceStats.totalEvents}
                          </p>
                        </CardContent>
                      </Card>
                      <Card className="bg-gradient-to-br from-indigo-50 to-white dark:from-indigo-950/20 dark:to-background border-indigo-200 dark:border-indigo-800/50">
                        <CardContent className="p-4">
                          <p className="text-sm text-muted-foreground mb-1">Avg Downtime</p>
                          <p className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">
                            {costAnalysis.maintenanceStats.avgDowntime.toFixed(1)}h
                          </p>
                        </CardContent>
                      </Card>
                      <Card className="bg-gradient-to-br from-cyan-50 to-white dark:from-cyan-950/20 dark:to-background border-cyan-200 dark:border-cyan-800/50">
                        <CardContent className="p-4">
                          <p className="text-sm text-muted-foreground mb-1">Preventive Ratio</p>
                          <p className="text-3xl font-bold text-cyan-600 dark:text-cyan-400">
                            {costAnalysis.maintenanceStats.preventiveRatio.toFixed(1)}%
                          </p>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="fuel">
                <div className="space-y-4">
                  <h4 className="font-semibold">Fuel Costs by Vehicle</h4>
                  {Object.entries(costAnalysis.fuelCostsByVehicle).length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {Object.entries(costAnalysis.fuelCostsByVehicle).slice(0, 12).map(([vehicleId, data]: [string, any]) => (
                        <Card key={vehicleId} className="bg-gradient-to-br from-blue-50 to-white dark:from-blue-950/20 dark:to-background border-blue-200 dark:border-blue-800/50">
                          <CardContent className="p-4">
                            <p className="font-semibold text-sm mb-2">{vehicleId}</p>
                            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mb-1">
                              ₹{data.totalCost.toLocaleString()}
                            </p>
                            <div className="text-xs text-muted-foreground space-y-0.5">
                              <p>Avg: ₹{data.avgPricePerLiter.toFixed(2)}/L</p>
                              <p>{data.totalLiters.toFixed(0)}L • {data.entries} entries</p>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-8">No fuel data available</p>
                  )}
                </div>
              </TabsContent>
              
              <TabsContent value="driver">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <Card className="bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/20 dark:to-background border-emerald-200 dark:border-emerald-800/50">
                      <CardContent className="p-4">
                        <p className="text-sm text-muted-foreground mb-1">Avg Wage Efficiency</p>
                        <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                          {costAnalysis.avgDriverWageEfficiency.toFixed(1)}x
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">Revenue vs Wage ratio</p>
                      </CardContent>
                    </Card>
                  </div>
                  <h4 className="font-semibold">Driver Performance</h4>
                  {costAnalysis.driverWageEfficiency.length > 0 ? (
                    <div className="space-y-2">
                      {costAnalysis.driverWageEfficiency.slice(0, 10).map((driver: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gradient-to-r from-slate-50 to-white dark:from-slate-950/20 dark:to-background rounded-lg border">
                          <span className="font-medium">{driver.driver}</span>
                          <div className="text-right">
                            <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                              {driver.efficiency.toFixed(1)}x efficiency
                            </p>
                            <p className="text-xs text-muted-foreground">
                              ₹{driver.revenue.toLocaleString()} revenue / ₹{driver.wage.toLocaleString()} wage
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-8">No driver wage data available</p>
                  )}
                </div>
              </TabsContent>
              
              <TabsContent value="operating">
                <div className="space-y-4">
                  <h4 className="font-semibold">Operating Cost per Kilometer by Vehicle</h4>
                  {Object.entries(costAnalysis.operatingCostPerKm).length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {Object.entries(costAnalysis.operatingCostPerKm).slice(0, 10).map(([vehicleId, data]: [string, any]) => (
                        <Card key={vehicleId} className="bg-gradient-to-br from-orange-50 to-white dark:from-orange-950/20 dark:to-background border-orange-200 dark:border-orange-800/50">
                          <CardContent className="p-4">
                            <p className="font-semibold mb-2">{vehicleId}</p>
                            <p className="text-3xl font-bold text-orange-600 dark:text-orange-400 mb-1">
                              ₹{data.costPerKm.toFixed(2)}/km
                            </p>
                            <div className="text-xs text-muted-foreground space-y-0.5">
                              <p>Total: ₹{data.totalCost.toLocaleString()} over {data.totalKm.toFixed(0)}km</p>
                              <p>{data.trips} trips</p>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-8">No operating cost data available</p>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* Performance Metrics */}
      {!loading && analytics.totalTrips > 0 && (
        <Card className="shadow-lg border-t-4 border-t-purple-500">
          <CardHeader className="bg-gradient-to-r from-purple-500/10 via-pink-500/5 to-transparent border-b">
            <CardTitle className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center shadow-lg ring-2 ring-purple-500/30">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold">Performance Metrics</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <Tabs defaultValue="margin" className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-4">
                <TabsTrigger value="margin">Margin Distribution</TabsTrigger>
                <TabsTrigger value="routes">Route Efficiency</TabsTrigger>
                <TabsTrigger value="outliers">Cost Outliers</TabsTrigger>
              </TabsList>
              
              <TabsContent value="margin">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-semibold mb-4">Profit Margin Distribution</h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-4 bg-gradient-to-r from-emerald-50 to-white dark:from-emerald-950/20 dark:to-background rounded-lg border-2 border-emerald-200 dark:border-emerald-800/50">
                        <div>
                          <p className="text-sm font-medium">Excellent (≥30%)</p>
                          <p className="text-xs text-muted-foreground">High profitability</p>
                        </div>
                        <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                          {performanceMetrics.marginDistribution.excellent}
                        </p>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-white dark:from-blue-950/20 dark:to-background rounded-lg border-2 border-blue-200 dark:border-blue-800/50">
                        <div>
                          <p className="text-sm font-medium">Good (20-30%)</p>
                          <p className="text-xs text-muted-foreground">Above average</p>
                        </div>
                        <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                          {performanceMetrics.marginDistribution.good}
                        </p>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-gradient-to-r from-amber-50 to-white dark:from-amber-950/20 dark:to-background rounded-lg border-2 border-amber-200 dark:border-amber-800/50">
                        <div>
                          <p className="text-sm font-medium">Fair (10-20%)</p>
                          <p className="text-xs text-muted-foreground">Needs improvement</p>
                        </div>
                        <p className="text-3xl font-bold text-amber-600 dark:text-amber-400">
                          {performanceMetrics.marginDistribution.fair}
                        </p>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-gradient-to-r from-red-50 to-white dark:from-red-950/20 dark:to-background rounded-lg border-2 border-red-200 dark:border-red-800/50">
                        <div>
                          <p className="text-sm font-medium">Poor (&lt;10%)</p>
                          <p className="text-xs text-muted-foreground">Requires attention</p>
                        </div>
                        <p className="text-3xl font-bold text-red-600 dark:text-red-400">
                          {performanceMetrics.marginDistribution.poor}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-center">
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Excellent (≥30%)', value: performanceMetrics.marginDistribution.excellent, fill: '#10b981' },
                            { name: 'Good (20-30%)', value: performanceMetrics.marginDistribution.good, fill: '#3b82f6' },
                            { name: 'Fair (10-20%)', value: performanceMetrics.marginDistribution.fair, fill: '#f59e0b' },
                            { name: 'Poor (<10%)', value: performanceMetrics.marginDistribution.poor, fill: '#ef4444' }
                          ]}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          outerRadius={100}
                          dataKey="value"
                        >
                          {[0, 1, 2, 3].map((index) => (
                            <Cell key={`cell-${index}`} fill={['#10b981', '#3b82f6', '#f59e0b', '#ef4444'][index]} />
                          ))}
                        </Pie>
                        <RechartsTooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="routes">
                <div className="space-y-4">
                  <h4 className="font-semibold">Top 10 Most Efficient Routes</h4>
                  <div className="space-y-2">
                    {performanceMetrics.routeEfficiency.slice(0, 10).map((route: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-4 bg-gradient-to-r from-slate-50 to-white dark:from-slate-950/20 dark:to-background rounded-lg border hover:shadow-md transition-shadow">
                        <div className="flex-1">
                          <p className="font-semibold">{route.route}</p>
                          <p className="text-xs text-muted-foreground">{route.distance.toFixed(0)} km</p>
                        </div>
                        <div className="text-right space-y-1">
                          <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                            {route.efficiencyScore.toFixed(2)}x
                          </p>
                          <p className="text-xs text-muted-foreground">
                            ₹{route.revenuePerKm.toFixed(2)}/km rev • ₹{route.costPerKm.toFixed(2)}/km cost
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="outliers">
                <div className="space-y-4">
                  <h4 className="font-semibold">High Cost Trips (&gt;1.5x Average)</h4>
                  {performanceMetrics.costOutliers.length > 0 ? (
                    <div className="space-y-2">
                      {performanceMetrics.costOutliers.map((outlier: any) => (
                        <Alert key={outlier.dispatchId} className="bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800/50">
                          <AlertTriangle className="h-4 w-4 text-red-600" />
                          <AlertDescription>
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-semibold text-red-900 dark:text-red-100">
                                  {outlier.vehicle} → {outlier.route}
                                </p>
                                <p className="text-sm text-red-800 dark:text-red-200 mt-1">
                                  Cost: ₹{outlier.cost.toLocaleString()} (Avg: ₹{outlier.avgCost.toLocaleString()})
                                </p>
                              </div>
                              <Badge variant="destructive" className="ml-2">
                                +{outlier.deviation.toFixed(0)}%
                              </Badge>
                            </div>
                          </AlertDescription>
                        </Alert>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
                      <p className="text-muted-foreground">No significant cost outliers detected</p>
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* Predictive Indicators */}
      {!loading && analytics.totalTrips > 0 && (
        <Card className="shadow-lg border-t-4 border-t-pink-500">
          <CardHeader className="bg-gradient-to-r from-pink-500/10 via-rose-500/5 to-transparent border-b">
            <CardTitle className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center shadow-lg ring-2 ring-pink-500/30">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold">Predictive Indicators</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <Tabs defaultValue="maintenance" className="w-full">
              <TabsList className="grid w-full grid-cols-4 mb-4">
                <TabsTrigger value="maintenance">Maintenance Due</TabsTrigger>
                <TabsTrigger value="fuel">Fuel Volatility</TabsTrigger>
                <TabsTrigger value="seasonal">Demand Patterns</TabsTrigger>
                <TabsTrigger value="depreciation">Depreciation</TabsTrigger>
              </TabsList>
              
              <TabsContent value="maintenance">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <Card className={`bg-gradient-to-br border-2 ${
                    predictiveIndicators.upcomingMaintenance > 0 
                      ? 'from-amber-50 to-white dark:from-amber-950/20 dark:to-background border-amber-300 dark:border-amber-800/50'
                      : 'from-emerald-50 to-white dark:from-emerald-950/20 dark:to-background border-emerald-300 dark:border-emerald-800/50'
                  }`}>
                    <CardContent className="p-4">
                      <p className="text-sm text-muted-foreground mb-1">Upcoming (Next 30 days)</p>
                      <p className={`text-4xl font-bold ${
                        predictiveIndicators.upcomingMaintenance > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                      }`}>
                        {predictiveIndicators.upcomingMaintenance}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">Maintenance events</p>
                    </CardContent>
                  </Card>
                  <Card className={`bg-gradient-to-br border-2 ${
                    predictiveIndicators.overdueMaintenance > 0 
                      ? 'from-red-50 to-white dark:from-red-950/20 dark:to-background border-red-300 dark:border-red-800/50'
                      : 'from-emerald-50 to-white dark:from-emerald-950/20 dark:to-background border-emerald-300 dark:border-emerald-800/50'
                  }`}>
                    <CardContent className="p-4">
                      <p className="text-sm text-muted-foreground mb-1">Overdue</p>
                      <p className={`text-4xl font-bold ${
                        predictiveIndicators.overdueMaintenance > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
                      }`}>
                        {predictiveIndicators.overdueMaintenance}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {predictiveIndicators.overdueMaintenance > 0 ? 'Requires immediate attention' : 'All on schedule'}
                      </p>
                    </CardContent>
                  </Card>
                </div>
                
                {(predictiveIndicators.upcomingMaintenanceList.length > 0 || predictiveIndicators.overdueMaintenanceList.length > 0) && (
                  <div className="space-y-4">
                    {predictiveIndicators.overdueMaintenanceList.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-red-600 dark:text-red-400 mb-2">⚠️ Overdue Maintenance</h4>
                        <div className="space-y-2">
                          {predictiveIndicators.overdueMaintenanceList.map((maint: any) => (
                            <Alert key={maint.id} className="bg-red-50 dark:bg-red-950/20 border-red-300 dark:border-red-800/50">
                              <AlertTriangle className="h-4 w-4 text-red-600" />
                              <AlertDescription>
                                <p className="font-semibold text-red-900 dark:text-red-100">
                                  Vehicle: {maint.vehicle_id} - {maint.maintenance_type}
                                </p>
                                <p className="text-sm text-red-800 dark:text-red-200">
                                  Due: {new Date(maint.next_due_date).toLocaleDateString()}
                                </p>
                              </AlertDescription>
                            </Alert>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {predictiveIndicators.upcomingMaintenanceList.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-amber-600 dark:text-amber-400 mb-2">📅 Upcoming Maintenance</h4>
                        <div className="space-y-2">
                          {predictiveIndicators.upcomingMaintenanceList.map((maint: any) => (
                            <Alert key={maint.id} className="bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/50">
                              <AlertDescription>
                                <p className="font-semibold text-amber-900 dark:text-amber-100">
                                  Vehicle: {maint.vehicle_id} - {maint.maintenance_type}
                                </p>
                                <p className="text-sm text-amber-800 dark:text-amber-200">
                                  Due: {new Date(maint.next_due_date).toLocaleDateString()}
                                </p>
                              </AlertDescription>
                            </Alert>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="fuel">
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card className="bg-gradient-to-br from-blue-50 to-white dark:from-blue-950/20 dark:to-background border-blue-200 dark:border-blue-800/50">
                      <CardContent className="p-4">
                        <p className="text-sm text-muted-foreground mb-1">Avg Fuel Price</p>
                        <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                          ₹{predictiveIndicators.avgFuelPrice.toFixed(2)}/L
                        </p>
                      </CardContent>
                    </Card>
                    <Card className={`bg-gradient-to-br border-2 ${
                      predictiveIndicators.fuelPriceVolatility > 10 
                        ? 'from-red-50 to-white dark:from-red-950/20 dark:to-background border-red-300 dark:border-red-800/50'
                        : 'from-emerald-50 to-white dark:from-emerald-950/20 dark:to-background border-emerald-300 dark:border-emerald-800/50'
                    }`}>
                      <CardContent className="p-4">
                        <p className="text-sm text-muted-foreground mb-1">Price Volatility</p>
                        <p className={`text-3xl font-bold ${
                          predictiveIndicators.fuelPriceVolatility > 10 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
                        }`}>
                          {predictiveIndicators.fuelPriceVolatility.toFixed(1)}%
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {predictiveIndicators.fuelPriceVolatility > 10 ? 'High variance' : 'Stable pricing'}
                        </p>
                      </CardContent>
                    </Card>
                  </div>
                  
                  {predictiveIndicators.fuelPriceTrend.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-4">Fuel Price Trend (Last 90 Days)</h4>
                      <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={predictiveIndicators.fuelPriceTrend}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="date" angle={-45} textAnchor="end" height={80} />
                          <YAxis />
                          <RechartsTooltip />
                          <Legend />
                          <Line type="monotone" dataKey="price" stroke="#3b82f6" strokeWidth={2} name="Price (₹/L)" />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </TabsContent>
              
              <TabsContent value="seasonal">
                <div className="space-y-4">
                  <h4 className="font-semibold">Trip Volume by Month</h4>
                  {Object.keys(predictiveIndicators.tripsByMonth).length > 0 ? (
                    <ResponsiveContainer width="100%" height={350}>
                      <BarChart data={Object.entries(predictiveIndicators.tripsByMonth).map(([month, count]) => ({
                        month,
                        trips: count
                      }))}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" angle={-45} textAnchor="end" height={100} />
                        <YAxis />
                        <RechartsTooltip />
                        <Legend />
                        <Bar dataKey="trips" fill="#8b5cf6" name="Number of Trips" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-center text-muted-foreground py-8">Not enough data for seasonal analysis</p>
                  )}
                </div>
              </TabsContent>
              
              <TabsContent value="depreciation">
                <div className="space-y-4">
                  <h4 className="font-semibold">Vehicle Depreciation Tracking</h4>
                  {predictiveIndicators.vehicleDepreciation.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {predictiveIndicators.vehicleDepreciation.map((vehicle: any) => (
                        <Card key={vehicle.vehicleId} className="bg-gradient-to-br from-purple-50 to-white dark:from-purple-950/20 dark:to-background border-purple-200 dark:border-purple-800/50">
                          <CardContent className="p-4">
                            <p className="font-semibold mb-2">{vehicle.vehicleId}</p>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Total Depreciation</span>
                                <span className="font-bold text-purple-600 dark:text-purple-400">
                                  ₹{vehicle.totalDepreciation.toLocaleString()}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Total Kilometers</span>
                                <span className="font-semibold">{vehicle.totalKm.toLocaleString()} km</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Rate</span>
                                <span className="font-semibold">₹{vehicle.depreciationPerKm.toFixed(2)}/km</span>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-8">No depreciation data available</p>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* Implementation Tracker */}
      <div className="mt-6">
        <RecommendationImplementationTracker />
      </div>

      {/* Recommendation History */}
      <div className="mt-6">
        <RecommendationHistoryViewer />
      </div>
    </div>
  );
};