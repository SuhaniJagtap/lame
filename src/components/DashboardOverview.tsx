import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Truck, 
  Shield, 
  AlertTriangle, 
  Clock, 
  TrendingUp, 
  MapPin,
  FileText,
  Users,
  Package,
  RefreshCw,
  Calculator,
  Activity,
  DollarSign,
  CheckCircle,
  XCircle,
  Calendar,
  BarChart3
} from 'lucide-react';
import { LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { useInventory } from '@/hooks/useInventory';
import { useIssues } from '@/hooks/useIssues';
import { useComplianceDocuments } from '@/hooks/useComplianceDocuments';
import { useCRM } from '@/hooks/useCRM';
import { useAuditLogs } from '@/hooks/useAuditLogs';
import { useTripProfitability } from '@/hooks/useTripProfitability';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { ProfitabilityDashboard } from '@/components/analytics/ProfitabilityDashboard';

import { RealTimeMetrics } from '@/components/analytics/RealTimeMetrics';
import { TripAnalysisModal } from '@/components/inventory/TripAnalysisModal';
import { DataHealthModal } from '@/components/inventory/DataHealthModal';
import { useAuth } from '@/contexts/AuthContext';
import { canSeeWidget } from '@/config/rolePermissions';

export const DashboardOverview = () => {
  const navigate = useNavigate();
  const { customAuth, userProfile } = useAuth();
  const role = customAuth.userProfile?.role || userProfile?.role;
  const showFinancials = canSeeWidget(role, 'overview.financials');
  const showProfitability = canSeeWidget(role, 'overview.profitability');
  const { vehicles, dispatchLogs, chemicalInventory, loading: inventoryLoading, refetch: refetchInventory } = useInventory();
  const { issues, loading: issuesLoading, refetch: refetchIssues } = useIssues();
  const { documents, loading: complianceLoading, refetch: refetchCompliance } = useComplianceDocuments();
  const { orders, customers, tickets, loading: crmLoading, refreshData: refetchCRM } = useCRM();
  const { auditLogs, loading: auditLoading, refetch: refetchAuditLogs } = useAuditLogs();
  const { 
    tripAnalysis, 
    enhancedDispatchLogs, 
    fuelEntries,
    vehicleOperatingCosts, 
    loading: profitabilityLoading 
  } = useTripProfitability();
  
  const [showTripAnalysisModal, setShowTripAnalysisModal] = useState(false);
  const [showDataHealthModal, setShowDataHealthModal] = useState(false);
  const [selectedDispatch, setSelectedDispatch] = useState<any>(null);
  
  const refreshIntervalRef = useRef<NodeJS.Timeout>();
  const realtimeChannelRef = useRef<any>();

  // Calculate KPI data dynamically
  const kpiData = useMemo(() => {
    // Fleet in Service count
    const activeVehiclesCount = vehicles.filter(v => 
      v.status === 'available' || v.status === 'in_transit' || v.status === 'loading'
    ).length;

    // On-Time Delivery percentage from dispatch logs
    const completedDispatches = dispatchLogs.filter(d => d.status === 'Delivered');
    const onTimeDeliveries = completedDispatches.filter(d => {
      if (!d.eta || !d.dispatch_time) return false;
      const eta = new Date(d.eta);
      const completed = new Date(); // Using current time as proxy for completion
      return completed <= eta;
    });
    const onTimePercentage = completedDispatches.length > 0 
      ? ((onTimeDeliveries.length / completedDispatches.length) * 100).toFixed(1)
      : '0.0';

    // Compliance Score from documents
    const validDocs = documents.filter(d => d.status === 'valid');
    const complianceScore = documents.length > 0 
      ? ((validDocs.length / documents.length) * 100).toFixed(1)
      : '100.0';

    // Active Incidents count
    const activeIncidents = issues.filter(i => 
      i.status === 'open' || i.status === 'in_progress'
    ).length;

    return [
      { 
        title: "Fleet in Service", 
        value: activeVehiclesCount.toString(), 
        change: `+${Math.max(0, activeVehiclesCount - 40)}`, 
        icon: Truck, 
        color: "blue" 
      },
      { 
        title: "On-Time Delivery", 
        value: `${onTimePercentage}%`, 
        change: completedDispatches.length > 10 ? "+2.1%" : "+0.5%", 
        icon: Clock, 
        color: "green" 
      },
      { 
        title: "Compliance Score", 
        value: `${complianceScore}%`, 
        change: parseFloat(complianceScore) > 95 ? "+0.5%" : "-1.2%", 
        icon: Shield, 
        color: "emerald" 
      },
      { 
        title: "Active Incidents", 
        value: activeIncidents.toString(), 
        change: `-${Math.max(0, 8 - activeIncidents)}`, 
        icon: AlertTriangle, 
        color: "red" 
      }
    ];
  }, [vehicles, dispatchLogs, documents, issues]);

  // Calculate vehicle status distribution
  const vehicleStatusData = useMemo(() => {
    const statusCounts = vehicles.reduce((acc, vehicle) => {
      const status = vehicle.status || 'unknown';
      let displayStatus = status;
      
      // Map status values to display names
      switch (status.toLowerCase()) {
        case 'in_transit':
          displayStatus = 'In Transit';
          break;
        case 'available':
          displayStatus = 'Available';
          break;
        case 'maintenance':
          displayStatus = 'Maintenance';
          break;
        case 'loading':
          displayStatus = 'Loading';
          break;
        default:
          displayStatus = 'Other';
      }
      
      acc[displayStatus] = (acc[displayStatus] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const colors = {
      'In Transit': '#3b82f6',
      'Loading': '#f59e0b', 
      'Maintenance': '#ef4444',
      'Available': '#10b981',
      'Other': '#6b7280'
    };

    return Object.entries(statusCounts).map(([name, value]) => ({
      name,
      value,
      color: colors[name as keyof typeof colors] || '#6b7280'
    }));
  }, [vehicles]);

  // Calculate delivery trend data from dispatch logs
  const deliveryTrendData = useMemo(() => {
    const monthlyData = dispatchLogs.reduce((acc, dispatch) => {
      const date = new Date(dispatch.dispatch_time);
      const month = date.toLocaleString('default', { month: 'short' });
      
      if (!acc[month]) {
        acc[month] = { month, total: 0, onTime: 0 };
      }
      
      acc[month].total += 1;
      
      // Check if delivery was on time
      if (dispatch.eta && dispatch.status === 'Delivered') {
        const eta = new Date(dispatch.eta);
        const now = new Date();
        if (now <= eta) {
          acc[month].onTime += 1;
        }
      }
      
      return acc;
    }, {} as Record<string, { month: string; total: number; onTime: number }>);

    return Object.values(monthlyData).slice(-6); // Last 6 months
  }, [dispatchLogs]);

  // Calculate compliance alerts from documents (expired and expiring soon)
  const complianceAlerts = useMemo(() => {
    const today = new Date();
    const urgentDocs = documents
      .filter(doc => {
        const expiryDate = new Date(doc.expiry_date);
        const daysUntilExpiry = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        // Include both expired documents (negative days) and expiring soon (next 30 days)
        return daysUntilExpiry <= 30;
      })
      .sort((a, b) => new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime())
      .slice(0, 8) // Show more alerts to include both expired and expiring
      .map(doc => {
        const expiryDate = new Date(doc.expiry_date);
        const daysLeft = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        
        return {
          id: doc.id,
          type: doc.type,
          vehicle: doc.vehicle_id,
          chemical: doc.chemical,
          daysLeft,
          status: daysLeft < 0 ? 'expired' : daysLeft <= 7 ? 'expiring_soon' : 'upcoming',
          priority: daysLeft < 0 ? 'high' : daysLeft <= 7 ? 'high' : daysLeft <= 14 ? 'medium' : 'low',
          expiryDate: doc.expiry_date
        };
      });

    return urgentDocs;
  }, [documents]);

  // Recent activities from audit logs
  const recentActivities = useMemo(() => {
    return auditLogs
      .slice(0, 6)
      .map(log => {
        const time = new Date(log.created_at).toLocaleTimeString([], { 
          hour: '2-digit', 
          minute: '2-digit' 
        });
        
        let activityType = 'general';
        if (log.entity_type === 'document' || log.action_type.toLowerCase().includes('document')) {
          activityType = 'compliance';
        } else if (log.entity_type === 'vehicle' || log.action_type.toLowerCase().includes('vehicle')) {
          activityType = 'departure';
        } else if (log.entity_type === 'issue' || log.action_type.toLowerCase().includes('issue')) {
          activityType = 'incident';
        } else if (log.action_type.toLowerCase().includes('deliver')) {
          activityType = 'delivery';
        }

        return {
          time,
          activity: log.description,
          type: activityType
        };
      });
  }, [auditLogs]);

  // Refresh all data function
  const refreshAllData = useCallback(async () => {
    console.log('🔄 Dashboard: Refreshing all data...');
    try {
      await Promise.all([
        refetchInventory(),
        refetchIssues(),
        refetchCompliance(),
        refetchCRM(),
        refetchAuditLogs()
      ]);
      console.log('✅ Dashboard: All data refreshed successfully');
    } catch (error) {
      console.error('❌ Dashboard: Error refreshing data:', error);
    }
  }, [refetchInventory, refetchIssues, refetchCompliance, refetchCRM, refetchAuditLogs]);

  // Set up real-time subscriptions
  useEffect(() => {
    console.log('🔧 Dashboard: Setting up real-time subscriptions...');
    
    // Create a channel for database changes
    const channel = supabase
      .channel('dashboard-realtime')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'vehicles' }, 
        () => {
          console.log('🚛 Dashboard: Vehicle data changed, refreshing...');
          refetchInventory();
        }
      )
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'chemical_inventory' }, 
        () => {
          console.log('🧪 Dashboard: Chemical inventory changed, refreshing...');
          refetchInventory();
        }
      )
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'dispatch_logs' }, 
        () => {
          console.log('📦 Dashboard: Dispatch logs changed, refreshing...');
          refetchInventory();
        }
      )
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'issues' }, 
        () => {
          console.log('⚠️ Dashboard: Issues changed, refreshing...');
          refetchIssues();
        }
      )
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'compliance_documents' }, 
        () => {
          console.log('📋 Dashboard: Compliance documents changed, refreshing...');
          refetchCompliance();
        }
      )
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'customers' }, 
        () => {
          console.log('👥 Dashboard: Customers changed, refreshing...');
          refetchCRM();
        }
      )
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'orders' }, 
        () => {
          console.log('📄 Dashboard: Orders changed, refreshing...');
          refetchCRM();
        }
      )
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'support_tickets' }, 
        () => {
          console.log('🎫 Dashboard: Support tickets changed, refreshing...');
          refetchCRM();
        }
      )
      .subscribe();
    
    realtimeChannelRef.current = channel;
    
    return () => {
      console.log('🔌 Dashboard: Cleaning up real-time subscriptions...');
      if (realtimeChannelRef.current) {
        supabase.removeChannel(realtimeChannelRef.current);
      }
    };
  }, [refetchInventory, refetchIssues, refetchCompliance, refetchCRM]);

  // Set up periodic refresh (every 30 seconds)
  useEffect(() => {
    console.log('⏰ Dashboard: Setting up periodic refresh...');
    refreshIntervalRef.current = setInterval(() => {
      console.log('⏰ Dashboard: Periodic refresh triggered');
      refreshAllData();
    }, 30000); // 30 seconds

    return () => {
      console.log('⏰ Dashboard: Cleaning up periodic refresh...');
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, [refreshAllData]);

  // Refresh when page becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        console.log('👁️ Dashboard: Page became visible, refreshing data...');
        refreshAllData();
      }
    };

    const handleFocus = () => {
      console.log('🎯 Dashboard: Window focused, refreshing data...');
      refreshAllData();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshAllData]);

  const isLoading = inventoryLoading || issuesLoading || complianceLoading || crmLoading || auditLoading;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard Overview</h1>
          <p className="text-gray-600 mt-2">Real-time insights into your chemical logistics operations</p>
        </div>
        <div className="flex items-center space-x-4">
          <Button
            variant="outline"
            size="sm"
            onClick={refreshAllData}
            disabled={isLoading}
            className="flex items-center space-x-2"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
          <div className="text-right">
            <p className="text-sm text-gray-500">Last updated: {new Date().toLocaleString()}</p>
            <p className="text-xs text-gray-400">Auto-refreshes every 30s</p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpiData.map((kpi, index) => {
          const IconComponent = kpi.icon;
          return (
            <Card key={index} className="hover:shadow-md transition-shadow duration-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">{kpi.title}</p>
                    <div className="flex items-center space-x-2 mt-2">
                      <p className="text-2xl font-bold text-gray-900">{kpi.value}</p>
                      <span className={`text-sm font-medium ${
                        kpi.change.startsWith('+') ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {kpi.change}
                      </span>
                    </div>
                  </div>
                  <div className={`w-12 h-12 bg-${kpi.color}-100 rounded-full flex items-center justify-center`}>
                    <IconComponent className={`w-6 h-6 text-${kpi.color}-600`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Vehicle Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Truck className="w-5 h-5" />
              <span>Fleet Status Distribution</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {vehicleStatusData.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center p-6">
                <Truck className="w-12 h-12 text-muted-foreground mb-3 opacity-50" />
                <p className="text-muted-foreground font-medium mb-1">No Vehicle Data</p>
                <p className="text-sm text-muted-foreground/70">Add vehicles to see status distribution</p>
              </div>
            ) : (
              <>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={vehicleStatusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        dataKey="value"
                      >
                        {vehicleStatusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-4 mt-4">
                  {vehicleStatusData.map((item, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                      <span className="text-sm text-gray-600">{item.name}: {item.value}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Delivery Performance Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <TrendingUp className="w-5 h-5" />
              <span>Delivery Performance Trend</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {deliveryTrendData.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center p-6">
                <TrendingUp className="w-12 h-12 text-muted-foreground mb-3 opacity-50" />
                <p className="text-muted-foreground font-medium mb-1">No Delivery Data</p>
                <p className="text-sm text-muted-foreground/70">Dispatch logs will appear here once available</p>
              </div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={deliveryTrendData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="onTime"
                      stackId="1"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.6}
                    />
                    <Area
                      type="monotone"
                      dataKey="total"
                      stackId="2"
                      stroke="#e5e7eb"
                      fill="#e5e7eb"
                      fillOpacity={0.3}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Compliance Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5" />
              <span>Compliance Alerts</span>
            </CardTitle>
          </CardHeader>
           <CardContent>
             {isLoading ? (
               <div className="space-y-3">
                 {[...Array(4)].map((_, i) => (
                   <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg animate-pulse">
                     <div className="flex items-center space-x-3">
                       <div className="w-2 h-2 rounded-full bg-gray-300"></div>
                       <div className="space-y-1">
                         <div className="h-4 bg-gray-300 rounded w-32"></div>
                         <div className="h-3 bg-gray-300 rounded w-24"></div>
                       </div>
                     </div>
                     <div className="px-2 py-1 text-xs rounded-full bg-gray-300 w-16 h-6"></div>
                   </div>
                 ))}
               </div>
             ) : complianceAlerts.length === 0 ? (
               <div className="text-center py-8">
                 <Shield className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                 <p className="text-gray-500 text-sm">All compliance documents are up to date</p>
               </div>
              ) : (
                <div className="space-y-3">
                  {complianceAlerts.map((alert, index) => (
                    <div 
                      key={index} 
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
                      onClick={() => navigate('/compliance')}
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-2 h-2 rounded-full ${
                          alert.status === 'expired' ? 'bg-red-600' :
                          alert.priority === 'high' ? 'bg-red-500' :
                          alert.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                        }`}></div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{alert.type}</p>
                          <p className="text-xs text-gray-600">
                            {alert.vehicle || alert.chemical} • {
                              alert.status === 'expired' 
                                ? `Expired ${Math.abs(alert.daysLeft)} days ago`
                                : alert.daysLeft === 0 
                                ? 'Expires today'
                                : `${alert.daysLeft} days left`
                            }
                          </p>
                        </div>
                      </div>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        alert.status === 'expired' ? 'bg-red-100 text-red-800' :
                        alert.priority === 'high' ? 'bg-red-100 text-red-800' :
                        alert.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {alert.status === 'expired' ? 'Expired' : 
                         alert.status === 'expiring_soon' ? 'Urgent' : 
                         alert.priority}
                      </span>
                    </div>
                  ))}
                </div>
              )}
           </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Clock className="w-5 h-5" />
              <span>Recent Activity</span>
            </CardTitle>
          </CardHeader>
           <CardContent>
             {isLoading ? (
               <div className="space-y-4">
                 {[...Array(4)].map((_, i) => (
                   <div key={i} className="flex items-start space-x-3 animate-pulse">
                     <div className="w-8 h-8 bg-gray-300 rounded-full flex-shrink-0 mt-1"></div>
                     <div className="flex-1 space-y-2">
                       <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                       <div className="h-3 bg-gray-300 rounded w-1/4"></div>
                     </div>
                   </div>
                 ))}
               </div>
             ) : recentActivities.length === 0 ? (
               <div className="text-center py-8">
                 <Clock className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                 <p className="text-gray-500 text-sm">No recent activities to display</p>
               </div>
             ) : (
               <div className="space-y-4">
                 {recentActivities.map((activity, index) => (
                   <div key={index} className="flex items-start space-x-3">
                     <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                       {activity.type === 'delivery' && <MapPin className="w-4 h-4 text-blue-600" />}
                       {activity.type === 'compliance' && <FileText className="w-4 h-4 text-green-600" />}
                       {activity.type === 'incident' && <AlertTriangle className="w-4 h-4 text-red-600" />}
                       {activity.type === 'departure' && <Truck className="w-4 h-4 text-purple-600" />}
                       {activity.type === 'general' && <Package className="w-4 h-4 text-gray-600" />}
                     </div>
                     <div className="flex-1">
                       <p className="text-sm text-gray-900">{activity.activity}</p>
                       <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                     </div>
                   </div>
                 ))}
               </div>
             )}
           </CardContent>
        </Card>
       </div>

      {/* Real-Time Profitability Metrics — owners only (financial figures) */}
      {showFinancials && (
        <div className="space-y-6">
          <RealTimeMetrics
            tripAnalysis={tripAnalysis}
            enhancedDispatchLogs={enhancedDispatchLogs}
          />
        </div>
      )}

      {/* Trip Profitability Analytics — owners only */}
      {showProfitability && (
      <>
      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader className="bg-gradient-to-r from-emerald-500/10 via-green-500/5 to-transparent border-b">
            <CardTitle className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 via-green-600 to-emerald-600 flex items-center justify-center shadow-lg ring-2 ring-emerald-500/30">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold text-foreground">Trip Profitability Analytics</span>
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-2">
              Data: {tripAnalysis.length} trips analyzed, {enhancedDispatchLogs.length} dispatches, {fuelEntries.length} fuel entries
              {profitabilityLoading && " • Loading..."}
            </p>
          </CardHeader>
          <CardContent>
            {profitabilityLoading ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-2">Loading analytics...</span>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Visual Analytics Charts */}
                {tripAnalysis.length > 0 && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4">
                    {/* Profitability Trend Chart */}
                    <Card className="shadow-md border-2 border-emerald-500/20">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          <TrendingUp className="w-5 h-5 text-emerald-600" />
                          <span>Profitability Trend</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={(() => {
                              // Group by dispatch date and calculate cumulative profit
                              const groupedData = enhancedDispatchLogs
                                .map(dispatch => {
                                  const analysis = tripAnalysis.find(t => t.dispatch_id === dispatch.id);
                                  const date = new Date(dispatch.dispatch_time);
                                  return {
                                    date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                                    timestamp: date.getTime(),
                                    revenue: Number(analysis?.total_revenue || 0),
                                    cost: Number(analysis?.total_cost || 0),
                                    profit: Number(analysis?.gross_profit || 0)
                                  };
                                })
                                .sort((a, b) => a.timestamp - b.timestamp)
                                .slice(-10); // Last 10 trips
                              return groupedData;
                            })()}>
                              <defs>
                                <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                              <XAxis dataKey="date" stroke="#6b7280" style={{ fontSize: '12px' }} />
                              <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} />
                              <Tooltip 
                                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                                formatter={(value: number) => `₹${value.toLocaleString('en-IN')}`}
                              />
                              <Area 
                                type="monotone" 
                                dataKey="profit" 
                                stroke="#10b981" 
                                fill="url(#profitGradient)"
                                strokeWidth={2}
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Revenue vs Cost Comparison */}
                    <Card className="shadow-md border-2 border-blue-500/20">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          <BarChart3 className="w-5 h-5 text-blue-600" />
                          <span>Revenue vs Cost Analysis</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={(() => {
                              // Group by vehicle and calculate totals
                              const vehicleData = enhancedDispatchLogs.reduce((acc, dispatch) => {
                                const analysis = tripAnalysis.find(t => t.dispatch_id === dispatch.id);
                                const vehicle = dispatch.vehicle || 'Unknown';
                                
                                if (!acc[vehicle]) {
                                  acc[vehicle] = { vehicle, revenue: 0, cost: 0 };
                                }
                                
                                acc[vehicle].revenue += Number(analysis?.total_revenue || 0);
                                acc[vehicle].cost += Number(analysis?.total_cost || 0);
                                
                                return acc;
                              }, {} as Record<string, { vehicle: string; revenue: number; cost: number }>);
                              
                              return Object.values(vehicleData).slice(0, 5); // Top 5 vehicles
                            })()}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                              <XAxis dataKey="vehicle" stroke="#6b7280" style={{ fontSize: '11px' }} />
                              <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} />
                              <Tooltip 
                                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                                formatter={(value: number) => `₹${value.toLocaleString('en-IN')}`}
                              />
                              <Bar dataKey="revenue" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                              <Bar dataKey="cost" fill="#ef4444" radius={[8, 8, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="flex justify-center gap-6 mt-3">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded bg-blue-500"></div>
                            <span className="text-xs text-gray-600">Revenue</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded bg-red-500"></div>
                            <span className="text-xs text-gray-600">Cost</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Profit Margin Distribution */}
                    <Card className="shadow-md border-2 border-purple-500/20">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          <DollarSign className="w-5 h-5 text-purple-600" />
                          <span>Profit Margin Distribution</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={(() => {
                                  const profitableTrips = tripAnalysis.filter(t => t.is_profitable).length;
                                  const unprofitableTrips = tripAnalysis.filter(t => !t.is_profitable).length;
                                  return [
                                    { name: 'Profitable Trips', value: profitableTrips, color: '#10b981' },
                                    { name: 'Unprofitable Trips', value: unprofitableTrips, color: '#ef4444' }
                                  ];
                                })()}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={90}
                                dataKey="value"
                                label={({ name, value }) => `${name}: ${value}`}
                                labelLine={{ stroke: '#6b7280', strokeWidth: 1 }}
                              >
                                {[{ name: 'Profitable', color: '#10b981' }, { name: 'Unprofitable', color: '#ef4444' }].map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                              </Pie>
                              <Tooltip 
                                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="flex justify-center gap-6 mt-3">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-green-500"></div>
                            <span className="text-xs text-gray-600">Profitable</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-red-500"></div>
                            <span className="text-xs text-gray-600">Unprofitable</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Average Profit per Vehicle */}
                    <Card className="shadow-md border-2 border-amber-500/20">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          <Truck className="w-5 h-5 text-amber-600" />
                          <span>Average Profit per Vehicle</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart 
                              data={(() => {
                                // Calculate average profit per vehicle
                                const vehicleStats = enhancedDispatchLogs.reduce((acc, dispatch) => {
                                  const analysis = tripAnalysis.find(t => t.dispatch_id === dispatch.id);
                                  const vehicle = dispatch.vehicle || 'Unknown';
                                  
                                  if (!acc[vehicle]) {
                                    acc[vehicle] = { vehicle, totalProfit: 0, count: 0 };
                                  }
                                  
                                  if (analysis) {
                                    acc[vehicle].totalProfit += Number(analysis.gross_profit || 0);
                                    acc[vehicle].count += 1;
                                  }
                                  
                                  return acc;
                                }, {} as Record<string, { vehicle: string; totalProfit: number; count: number }>);
                                
                                return Object.values(vehicleStats)
                                  .map(v => ({
                                    vehicle: v.vehicle,
                                    avgProfit: v.count > 0 ? v.totalProfit / v.count : 0
                                  }))
                                  .sort((a, b) => b.avgProfit - a.avgProfit)
                                  .slice(0, 5);
                              })()}
                              layout="vertical"
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                              <XAxis type="number" stroke="#6b7280" style={{ fontSize: '12px' }} />
                              <YAxis dataKey="vehicle" type="category" stroke="#6b7280" style={{ fontSize: '11px' }} width={80} />
                              <Tooltip 
                                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                                formatter={(value: number) => `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
                              />
                              <Bar dataKey="avgProfit" fill="#f59e0b" radius={[0, 8, 8, 0]}>
                                {(() => {
                                  const vehicleStats = enhancedDispatchLogs.reduce((acc, dispatch) => {
                                    const analysis = tripAnalysis.find(t => t.dispatch_id === dispatch.id);
                                    const vehicle = dispatch.vehicle || 'Unknown';
                                    
                                    if (!acc[vehicle]) {
                                      acc[vehicle] = { vehicle, totalProfit: 0, count: 0 };
                                    }
                                    
                                    if (analysis) {
                                      acc[vehicle].totalProfit += Number(analysis.gross_profit || 0);
                                      acc[vehicle].count += 1;
                                    }
                                    
                                    return acc;
                                  }, {} as Record<string, { vehicle: string; totalProfit: number; count: number }>);
                                  
                                  return Object.values(vehicleStats)
                                    .map(v => ({
                                      vehicle: v.vehicle,
                                      avgProfit: v.count > 0 ? v.totalProfit / v.count : 0
                                    }))
                                    .sort((a, b) => b.avgProfit - a.avgProfit)
                                    .slice(0, 5)
                                    .map((entry, index) => (
                                      <Cell key={`cell-${index}`} fill={entry.avgProfit > 0 ? '#10b981' : '#ef4444'} />
                                    ));
                                })()}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}

                <ProfitabilityDashboard hideHeader />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Trip Analysis Section */}
      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader className="bg-gradient-to-r from-blue-500/10 via-indigo-500/5 to-transparent border-b pb-4">
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 via-indigo-600 to-blue-600 flex items-center justify-center shadow-lg ring-2 ring-blue-500/30">
                  <Calculator className="w-6 h-6 text-white" />
                </div>
                <span className="text-2xl font-bold text-foreground">Trip Analysis</span>
              </div>
              <Button
                onClick={() => setShowDataHealthModal(true)}
                variant="outline"
                size="sm"
                className="flex items-center space-x-2"
              >
                <Activity className="w-4 h-4" />
                <span>Data Health</span>
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {enhancedDispatchLogs?.map((dispatch) => {
                // Find corresponding trip analysis for this dispatch
                const analysis = tripAnalysis.find(t => t.dispatch_id === dispatch.id);
                const hasAnalysis = analysis && analysis.total_revenue > 0;
                
                return (
                  <Card key={dispatch.id} className={`border-l-4 ${hasAnalysis ? 'border-l-green-500' : 'border-l-gray-300'}`}>
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-semibold text-sm">{dispatch.chemical_name}</h4>
                            <p className="text-xs text-gray-600">{dispatch.quantity} {dispatch.unit} to {dispatch.destination}</p>
                            <p className="text-xs text-gray-500 mt-1">Vehicle: {dispatch.vehicle}</p>
                          </div>
                          <div className="text-right">
                            <Badge 
                              variant={dispatch.status === 'Delivered' ? 'default' : 'secondary'}
                              className="text-xs mb-1"
                            >
                              {dispatch.status}
                            </Badge>
                            {hasAnalysis && (
                              <Badge 
                                variant={analysis.is_profitable ? 'default' : 'destructive'}
                                className="text-xs block"
                              >
                                {analysis.is_profitable ? 'Profitable' : 'Loss'}
                              </Badge>
                            )}
                          </div>
                        </div>
                        
                        {hasAnalysis ? (
                          <div className="space-y-2">
                            <div className="flex justify-between text-xs">
                              <span className="text-gray-600">Revenue:</span>
                              <span className="font-medium text-green-600">₹{Number(analysis.total_revenue).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-gray-600">Total Cost:</span>
                              <span className="font-medium text-red-600">₹{Number(analysis.total_cost).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-xs font-semibold">
                              <span className="text-gray-600">Gross Profit:</span>
                              <span className={`${Number(analysis.gross_profit) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                ₹{Number(analysis.gross_profit).toLocaleString()}
                              </span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-gray-600">Margin:</span>
                              <span className={`font-medium ${Number(analysis.profit_margin) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {Number(analysis.profit_margin).toFixed(1)}%
                              </span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-gray-600">Cost/km:</span>
                              <span className="font-medium text-gray-700">₹{Number(analysis.cost_per_km).toFixed(2)}</span>
                            </div>
                          </div>
                        ) : dispatch.selling_price ? (
                          <div className="space-y-2">
                            <div className="flex justify-between text-xs">
                              <span className="text-gray-600">Selling Price:</span>
                              <span className="font-medium">₹{Number(dispatch.selling_price).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-gray-600">Distance:</span>
                              <span className="font-medium">{dispatch.distance_km ? `${dispatch.distance_km} km` : 'Not set'}</span>
                            </div>
                            <div className="text-xs text-amber-600 font-medium">
                              Analysis pending - calculate profitability
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs text-gray-500 italic">
                            Missing pricing data for analysis
                          </div>
                        )}
                        
                        <Button
                          onClick={() => {
                            setSelectedDispatch({ ...dispatch, tripAnalysis: analysis });
                            setShowTripAnalysisModal(true);
                          }}
                          variant="outline"
                          size="sm"
                          className="w-full"
                        >
                          <BarChart className="w-3 h-3 mr-1" />
                          {hasAnalysis ? 'View Details' : 'Analyze Trip'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {(!enhancedDispatchLogs || enhancedDispatchLogs.length === 0) && (
              <div className="text-center py-8 text-gray-500">
                <Calculator className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>No dispatch logs available for analysis</p>
                <p className="text-sm">Create dispatches to see profitability insights</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      </>
      )}

      {/* Modals */}
      <TripAnalysisModal
        isOpen={showTripAnalysisModal}
        onClose={() => setShowTripAnalysisModal(false)}
        dispatch={selectedDispatch}
        tripAnalysis={selectedDispatch?.tripAnalysis}
        tripCosts={undefined}
      />

      <DataHealthModal
        isOpen={showDataHealthModal}
        onClose={() => setShowDataHealthModal(false)}
      />
    </div>
  );
};
