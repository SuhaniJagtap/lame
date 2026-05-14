import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  TrendingUp, 
  TrendingDown,
  DollarSign, 
  Percent,
  Target,
  AlertCircle,
  Navigation,
  Activity,
  Gauge
} from 'lucide-react';
import { TripAnalysis, EnhancedDispatchLog } from '@/hooks/useTripProfitability';

interface RealTimeMetricsProps {
  tripAnalysis: TripAnalysis[];
  enhancedDispatchLogs: EnhancedDispatchLog[];
  className?: string;
}

export const RealTimeMetrics: React.FC<RealTimeMetricsProps> = ({
  tripAnalysis,
  enhancedDispatchLogs,
  className
}) => {
  const metrics = useMemo(() => {
    // Real-time calculations from actual data
    const totalTrips = enhancedDispatchLogs.length;
    const analyzedTrips = tripAnalysis.length;
    const pendingAnalysis = totalTrips - analyzedTrips;
    
    // Revenue metrics from analyzed trips
    const totalRevenue = tripAnalysis.reduce((sum, trip) => sum + (Number(trip.total_revenue) || 0), 0);
    const totalCost = tripAnalysis.reduce((sum, trip) => sum + (Number(trip.total_cost) || 0), 0);
    const totalProfit = totalRevenue - totalCost;
    
    // Performance metrics
    const profitableTrips = tripAnalysis.filter(trip => trip.is_profitable === true).length;
    const profitabilityRate = analyzedTrips > 0 ? (profitableTrips / analyzedTrips) * 100 : 0;
    const averageMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
    
    // Recent performance (last 10 trips)
    const recentTrips = tripAnalysis.slice(-10);
    const recentRevenue = recentTrips.reduce((sum, trip) => sum + (Number(trip.total_revenue) || 0), 0);
    const recentCost = recentTrips.reduce((sum, trip) => sum + (Number(trip.total_cost) || 0), 0);
    const recentProfit = recentRevenue - recentCost;
    const recentMargin = recentRevenue > 0 ? (recentProfit / recentRevenue) * 100 : 0;
    
    // Trend analysis
    const isPerformingBetter = recentMargin > averageMargin;
    const marginTrend = recentMargin - averageMargin;
    
    // Cost efficiency
    const avgCostPerTrip = analyzedTrips > 0 ? totalCost / analyzedTrips : 0;
    const avgRevenuePerTrip = analyzedTrips > 0 ? totalRevenue / analyzedTrips : 0;
    
    // Distance and efficiency metrics
    const totalDistance = tripAnalysis.reduce((sum, trip) => sum + (Number(trip.distance_km) || 0), 0);
    const avgDistance = analyzedTrips > 0 ? totalDistance / analyzedTrips : 0;
    const revenuePerKm = totalDistance > 0 ? totalRevenue / totalDistance : 0;
    const costPerKm = totalDistance > 0 ? totalCost / totalDistance : 0;

    return {
      totalTrips,
      analyzedTrips,
      pendingAnalysis,
      totalRevenue,
      totalCost,
      totalProfit,
      profitableTrips,
      profitabilityRate,
      averageMargin,
      recentMargin,
      isPerformingBetter,
      marginTrend,
      avgCostPerTrip,
      avgRevenuePerTrip,
      avgDistance,
      revenuePerKm,
      costPerKm,
      totalDistance
    };
  }, [tripAnalysis, enhancedDispatchLogs]);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Cost - Red Theme */}
        <Card className="relative overflow-hidden hover:shadow-xl transition-all duration-300 border-t-4 border-t-red-500 group">
          <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 via-red-400/5 to-transparent" />
          <CardContent className="p-6 relative">
            <div className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Total Cost
                </p>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-lg ring-2 ring-red-500/20 shrink-0">
                  <DollarSign className="w-5 h-5 text-white" />
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-3xl font-bold text-red-600 dark:text-red-400 tabular-nums leading-tight whitespace-nowrap">
                  ₹{metrics.totalCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </p>
                <p className="text-xs text-muted-foreground">
                  ₹{Math.round(metrics.avgCostPerTrip).toLocaleString('en-IN')}/trip avg
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cost per km - Orange Theme */}
        <Card className="relative overflow-hidden hover:shadow-xl transition-all duration-300 border-t-4 border-t-orange-500 group">
          <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 via-orange-400/5 to-transparent" />
          <CardContent className="p-6 relative">
            <div className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Cost per km
                </p>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-lg ring-2 ring-orange-500/20 shrink-0">
                  <Target className="w-5 h-5 text-white" />
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-3xl font-bold text-orange-600 dark:text-orange-400 tabular-nums leading-tight whitespace-nowrap">
                  ₹{metrics.costPerKm.toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground">
                  Operational efficiency
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Revenue per km - Green Theme */}
        <Card className="relative overflow-hidden hover:shadow-xl transition-all duration-300 border-t-4 border-t-emerald-500 group">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-emerald-400/5 to-transparent" />
          <CardContent className="p-6 relative">
            <div className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Revenue per km
                </p>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-lg ring-2 ring-emerald-500/20 shrink-0">
                  <Percent className="w-5 h-5 text-white" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums leading-tight whitespace-nowrap">
                    ₹{metrics.revenuePerKm.toFixed(2)}
                  </p>
                  {metrics.revenuePerKm > metrics.costPerKm ? (
                    <TrendingUp className="w-5 h-5 text-emerald-500 shrink-0" />
                  ) : (
                    <TrendingDown className="w-5 h-5 text-red-500 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Distance profitability
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Total Distance - Blue Theme */}
        <Card className="relative overflow-hidden hover:shadow-xl transition-all duration-300 border-t-4 border-t-blue-500 group">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-blue-400/5 to-transparent" />
          <CardContent className="p-6 relative">
            <div className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Total Distance
                </p>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg ring-2 ring-blue-500/20 shrink-0">
                  <Navigation className="w-5 h-5 text-white" />
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 tabular-nums leading-tight whitespace-nowrap">
                  {Math.round(metrics.totalDistance).toLocaleString('en-IN')} km
                </p>
                <p className="text-xs text-muted-foreground">
                  Avg {metrics.avgDistance.toFixed(0)} km/trip
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Efficiency Metrics - Purple Theme */}
        <Card className="shadow-lg border-t-4 border-t-purple-500 hover:shadow-xl transition-all duration-300">
          <CardHeader className="bg-gradient-to-r from-purple-500/10 via-violet-500/5 to-transparent border-b pb-4">
            <CardTitle className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 via-violet-600 to-purple-600 flex items-center justify-center shadow-lg ring-2 ring-purple-500/30">
                <Gauge className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-foreground">Efficiency Metrics</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 px-4">
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2 flex flex-col items-center">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider text-center">Revenue per km</p>
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  ₹{metrics.revenuePerKm.toFixed(2)}
                </p>
              </div>
              <div className="space-y-2 flex flex-col items-center">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider text-center">Cost per km</p>
                <p className="text-2xl font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                  ₹{metrics.costPerKm.toFixed(2)}
                </p>
              </div>
              <div className="space-y-2 flex flex-col items-center">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider text-center">Avg Distance</p>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 tabular-nums whitespace-nowrap">
                  {metrics.avgDistance.toFixed(0)} km
                </p>
              </div>
              <div className="space-y-2 flex flex-col items-center">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider text-center">Gross Profit</p>
                <p className={`text-2xl font-bold tabular-nums ${
                  metrics.totalProfit >= 0 
                    ? 'text-emerald-600 dark:text-emerald-400' 
                    : 'text-red-600 dark:text-red-400'
                }`}>
                  ₹{Math.round(metrics.totalProfit).toLocaleString('en-IN')}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Performance Indicators - Teal Theme */}
        <Card className="shadow-lg border-t-4 border-t-teal-500 hover:shadow-xl transition-all duration-300">
          <CardHeader className="bg-gradient-to-r from-teal-500/10 via-cyan-500/5 to-transparent border-b pb-4">
            <CardTitle className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 via-cyan-600 to-teal-600 flex items-center justify-center shadow-lg ring-2 ring-teal-500/30">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-foreground">Performance Indicators</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 rounded-lg bg-gradient-to-r from-background to-primary/5 border border-primary/10">
                <span className="text-sm font-semibold text-foreground">Revenue Target</span>
                <Badge 
                  className={`text-xs font-bold shadow-md ${
                    metrics.totalRevenue >= 100000 
                      ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white border-0' 
                      : 'bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0'
                  }`}
                >
                  {metrics.totalRevenue >= 100000 ? '✓ On Track' : '⚠ Below Target'}
                </Badge>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-gradient-to-r from-background to-primary/5 border border-primary/10">
                <span className="text-sm font-semibold text-foreground">Margin Health</span>
                <Badge 
                  className={`text-xs font-bold shadow-md ${
                    metrics.averageMargin >= 15 
                      ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white border-0' 
                      : metrics.averageMargin >= 10 
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white border-0' 
                      : 'bg-gradient-to-r from-red-500 to-orange-500 text-white border-0'
                  }`}
                >
                  {metrics.averageMargin >= 15 ? '✨ Healthy' : metrics.averageMargin >= 10 ? '~ Fair' : '✗ Poor'}
                </Badge>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-gradient-to-r from-background to-primary/5 border border-primary/10">
                <span className="text-sm font-semibold text-foreground">Data Completeness</span>
                <Badge 
                  className={`text-xs font-bold shadow-md ${
                    metrics.pendingAnalysis === 0 
                      ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white border-0' 
                      : 'bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0'
                  }`}
                >
                  {((metrics.analyzedTrips / metrics.totalTrips) * 100).toFixed(0)}% Complete
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};