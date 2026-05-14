
import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Clock, 
  Target,
  Download,
  Filter,
  Calendar
} from 'lucide-react';
import { useInventory } from '@/hooks/useInventory';

export const MISDashboard = () => {
  const [timeRange, setTimeRange] = useState('month');
  const { dispatchLogs, vehicles, loading } = useInventory();

  // Calculate dynamic data from dispatch logs
  const revenueData = useMemo(() => {
    if (!dispatchLogs || dispatchLogs.length === 0) return [];
    
    const monthlyData = new Map();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    dispatchLogs.forEach(log => {
      const date = new Date(log.dispatch_time);
      const monthKey = months[date.getMonth()];
      
      if (!monthlyData.has(monthKey)) {
        monthlyData.set(monthKey, { month: monthKey, revenue: 0, profit: 0, cost: 0 });
      }
      
      const data = monthlyData.get(monthKey);
      data.revenue += log.selling_price || 0;
      data.cost += log.total_cost || 0;
      data.profit = data.revenue - data.cost;
    });
    
    return Array.from(monthlyData.values()).slice(-6);
  }, [dispatchLogs]);

  const vehicleUtilizationData = useMemo(() => {
    if (!dispatchLogs || !vehicles || vehicles.length === 0) return [];
    
    const vehicleStats = new Map();
    
    dispatchLogs.forEach(log => {
      if (!vehicleStats.has(log.vehicle)) {
        vehicleStats.set(log.vehicle, { vehicle: log.vehicle, trips: 0, revenue: 0 });
      }
      
      const stats = vehicleStats.get(log.vehicle);
      stats.trips += 1;
      stats.revenue += log.selling_price || 0;
    });
    
    return Array.from(vehicleStats.values()).map(v => ({
      ...v,
      utilization: Math.min(100, (v.trips / 30) * 100) // Simplified utilization calculation
    })).slice(0, 5);
  }, [dispatchLogs, vehicles]);

  const kpis = useMemo(() => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const monthlyLogs = dispatchLogs.filter(d => {
      const date = new Date(d.dispatch_time);
      return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    });
    
    const monthlyRevenue = monthlyLogs.reduce((sum, d) => sum + (d.selling_price || 0), 0);
    const avgCostPerTrip = monthlyLogs.length > 0 
      ? monthlyLogs.reduce((sum, d) => sum + (d.total_cost || 0), 0) / monthlyLogs.length 
      : 0;
    
    const onTimeDeliveries = monthlyLogs.filter(d => d.status === 'Delivered').length;
    const totalDeliveries = monthlyLogs.filter(d => d.status !== 'Cancelled').length;
    const onTimePercentage = totalDeliveries > 0 ? (onTimeDeliveries / totalDeliveries) * 100 : 0;
    
    const activeVehicles = vehicles.filter(v => v.status === 'active').length;
    const totalVehicles = vehicles.length;
    const fleetUtilization = totalVehicles > 0 ? (activeVehicles / totalVehicles) * 100 : 0;
    
    return [
      {
        title: 'Monthly Revenue',
        value: monthlyRevenue > 0 ? `₹${monthlyRevenue.toLocaleString()}` : '₹0',
        change: 'N/A',
        trend: 'up',
        icon: DollarSign
      },
      {
        title: 'Avg Cost per Trip',
        value: avgCostPerTrip > 0 ? `₹${Math.round(avgCostPerTrip).toLocaleString()}` : '₹0',
        change: 'N/A',
        trend: 'down',
        icon: Target
      },
      {
        title: 'On-Time Delivery',
        value: onTimePercentage > 0 ? `${onTimePercentage.toFixed(1)}%` : '0%',
        change: 'N/A',
        trend: 'up',
        icon: Clock
      },
      {
        title: 'Fleet Utilization',
        value: fleetUtilization > 0 ? `${fleetUtilization.toFixed(1)}%` : '0%',
        change: 'N/A',
        trend: 'up',
        icon: TrendingUp
      }
    ];
  }, [dispatchLogs, vehicles]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-gray-500">Loading analytics data...</p>
      </div>
    );
  }

  if (!dispatchLogs || dispatchLogs.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">MIS Analytics Dashboard</h1>
            <p className="text-gray-600 mt-2">No data available yet. Start adding dispatch logs to see analytics.</p>
          </div>
        </div>
        <Card>
          <CardContent className="p-12 text-center">
            <p className="text-gray-500">No dispatch data available. Analytics will appear once you start recording deliveries.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">MIS Analytics Dashboard</h1>
          <p className="text-gray-600 mt-2">Comprehensive business intelligence and performance metrics</p>
        </div>
        <div className="flex space-x-3">
          <Button variant="outline" className="flex items-center space-x-2">
            <Calendar className="w-4 h-4" />
            <span>This Month</span>
          </Button>
          <Button variant="outline" className="flex items-center space-x-2">
            <Filter className="w-4 h-4" />
            <span>Filters</span>
          </Button>
          <Button className="flex items-center space-x-2">
            <Download className="w-4 h-4" />
            <span>Export Report</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpis.map((kpi, index) => {
          const IconComponent = kpi.icon;
          return (
            <Card key={index} className="hover:shadow-md transition-shadow duration-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">{kpi.title}</p>
                    <div className="flex items-center space-x-2 mt-2">
                      <p className="text-2xl font-bold text-gray-900">{kpi.value}</p>
                      <div className={`flex items-center space-x-1 ${
                        kpi.trend === 'up' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {kpi.trend === 'up' ? (
                          <TrendingUp className="w-4 h-4" />
                        ) : (
                          <TrendingDown className="w-4 h-4" />
                        )}
                        <span className="text-sm font-medium">{kpi.change}</span>
                      </div>
                    </div>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <IconComponent className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue & Profit Trend */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue & Profit Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              {revenueData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value) => [`₹${value.toLocaleString()}`, '']} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stackId="1"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.6}
                      name="Revenue"
                    />
                    <Area
                      type="monotone"
                      dataKey="profit"
                      stackId="2"
                      stroke="#10b981"
                      fill="#10b981"
                      fillOpacity={0.8}
                      name="Profit"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500">No revenue data available</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Vehicle Utilization */}
        <Card>
          <CardHeader>
            <CardTitle>Vehicle Utilization Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              {vehicleUtilizationData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={vehicleUtilizationData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="vehicle" angle={-45} textAnchor="end" height={80} />
                    <YAxis />
                    <Tooltip formatter={(value) => [`${typeof value === 'number' ? value.toFixed(1) : value}%`, 'Utilization']} />
                    <Bar dataKey="utilization" fill="#3b82f6" name="Utilization %" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500">No vehicle data available</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
