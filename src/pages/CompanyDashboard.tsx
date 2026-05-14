import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Building2, Users, TrendingUp, Package, Truck, AlertTriangle, DollarSign } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCompanyAuth } from '@/hooks/useCompanyAuth';
import { useInventory } from '@/hooks/useInventory';
import { LoadingSpinner } from '@/components/LoadingSpinner';
// supabase no longer needed; all DB access via rpc()
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';

const CompanyDashboard = () => {
  const { customAuth } = useAuth();
  const { companyInfo, loading, hasCompany, companyName, isCompanyActive } = useCompanyAuth();
  const { vehicles, dispatchLogs, chemicalInventory, loading: inventoryLoading } = useInventory();
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeVehicles: 0,
    pendingOrders: 0,
    monthlyRevenue: 0
  });
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [systemAlerts, setSystemAlerts] = useState<any[]>([]);

  useEffect(() => {
    if (hasCompany && isCompanyActive && customAuth.customSession?.sessionToken) {
      fetchStats();
      fetchRecentActivity();
      fetchSystemAlerts();
    }
  }, [hasCompany, isCompanyActive, customAuth.customSession?.sessionToken]);

  useEffect(() => {
    // Calculate stats from real data
    if (vehicles && dispatchLogs) {
      const activeVehicleCount = vehicles.filter(v => v.status === 'active').length;
      const pendingOrderCount = dispatchLogs.filter(d => d.status === 'Pending').length;
      
      // Calculate monthly revenue from dispatch logs
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      const monthlyRevenue = dispatchLogs
        .filter(d => {
          const dispatchDate = new Date(d.dispatch_time);
          return dispatchDate.getMonth() === currentMonth && 
                 dispatchDate.getFullYear() === currentYear &&
                 d.selling_price;
        })
        .reduce((sum, d) => sum + (d.selling_price || 0), 0);

      setStats(prev => ({
        ...prev,
        activeVehicles: activeVehicleCount,
        pendingOrders: pendingOrderCount,
        monthlyRevenue
      }));
    }
  }, [vehicles, dispatchLogs]);

  const fetchStats = async () => {
    if (!customAuth.customSession?.sessionToken) return;
    
    try {
      // Fetch user count
      const { data: users, error: usersError } = await rpc('get_user_profiles', {
        session_token: customAuth.customSession.sessionToken
      });
      
      if (!usersError && users) {
        setStats(prev => ({ ...prev, totalUsers: users.length }));
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchRecentActivity = async () => {
    if (!customAuth.customSession?.sessionToken) return;
    
    try {
      const { data: auditLogs, error } = await rpc('get_audit_logs', {
        session_token: customAuth.customSession.sessionToken
      });
      
      if (!error && auditLogs) {
        setRecentActivity(auditLogs.slice(0, 4));
      }
    } catch (error) {
      console.error('Error fetching recent activity:', error);
    }
  };

  const fetchSystemAlerts = async () => {
    if (!customAuth.customSession?.sessionToken) return;
    
    try {
      const alerts: any[] = [];
      
      // Check for expiring documents (next 30 days) via RPC
      const today = new Date().toISOString().split('T')[0];
      const in30 = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const { data: allDocs } = await rpc('get_compliance_documents', {
        session_token: customAuth.customSession.sessionToken,
      });
      const docs = (allDocs ?? []).filter(
        (d) => d.expiry_date >= today && d.expiry_date <= in30,
      );

      if (docs && docs.length > 0) {
        alerts.push({
          type: 'warning',
          title: 'Document Expiry',
          message: `${docs.length} document${docs.length > 1 ? 's' : ''} expiring within 30 days`,
          color: 'red'
        });
      }
      
      // Check for vehicles needing maintenance
      const maintenanceVehicles = vehicles.filter(v => v.status === 'maintenance');
      if (maintenanceVehicles.length > 0) {
        alerts.push({
          type: 'warning',
          title: 'Vehicle Maintenance',
          message: `${maintenanceVehicles.length} vehicle${maintenanceVehicles.length > 1 ? 's' : ''} need service`,
          color: 'yellow'
        });
      }
      
      // Check for low stock chemicals
      const lowStockItems = chemicalInventory.filter(c => c.quantity <= c.min_threshold);
      if (lowStockItems.length > 0) {
        alerts.push({
          type: 'info',
          title: 'Inventory Low',
          message: `${lowStockItems.length} chemical${lowStockItems.length > 1 ? 's' : ''} running low`,
          color: 'blue'
        });
      }
      
      setSystemAlerts(alerts);
    } catch (error) {
      console.error('Error fetching system alerts:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!hasCompany) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle className="text-center text-red-600">No Company Found</CardTitle>
            <CardDescription className="text-center">
              Your account is not linked to any company. Please contact your administrator.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (!isCompanyActive) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle className="text-center text-yellow-600">Company Inactive</CardTitle>
            <CardDescription className="text-center">
              Your company account is currently inactive. Please contact your administrator.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Building2 className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{companyName}</h1>
                <p className="text-gray-600">Company Dashboard</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Badge variant="default" className="bg-green-100 text-green-800">
                Active
              </Badge>
              <div className="text-sm text-gray-500">
                Welcome, {customAuth.userProfile?.name}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalUsers}</div>
              <p className="text-xs text-muted-foreground">
                Active employees and drivers
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Vehicles</CardTitle>
              <Truck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.activeVehicles}</div>
              <p className="text-xs text-muted-foreground">
                Vehicles in operation
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Orders</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.pendingOrders}</div>
              <p className="text-xs text-muted-foreground">
                Orders awaiting dispatch
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">₹{stats.monthlyRevenue.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                This month's earnings
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <Card className="hover:shadow-md transition-shadow duration-300">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Common tasks for your company
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full justify-start hover:scale-105 transition-transform duration-200" variant="outline">
                <Users className="w-4 h-4 mr-2" />
                Manage Users
              </Button>
              <Button className="w-full justify-start hover:scale-105 transition-transform duration-200" variant="outline">
                <Truck className="w-4 h-4 mr-2" />
                Fleet Management
              </Button>
              <Button className="w-full justify-start hover:scale-105 transition-transform duration-200" variant="outline">
                <Package className="w-4 h-4 mr-2" />
                Inventory Control
              </Button>
              <Button className="w-full justify-start hover:scale-105 transition-transform duration-200" variant="outline">
                <TrendingUp className="w-4 h-4 mr-2" />
                Analytics & Reports
              </Button>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow duration-300">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>
                Latest updates in your company
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentActivity.length > 0 ? (
                  recentActivity.map((activity, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <p className="text-sm">{activity.description}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No recent activity</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow duration-300">
            <CardHeader>
              <CardTitle>System Alerts</CardTitle>
              <CardDescription>
                Important notifications
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {systemAlerts.length > 0 ? (
                  systemAlerts.map((alert, index) => (
                    <div key={index} className="flex items-start space-x-2">
                      <AlertTriangle className={`w-4 h-4 text-${alert.color}-500 mt-0.5`} />
                      <div>
                        <p className="text-sm font-medium">{alert.title}</p>
                        <p className="text-xs text-gray-500">{alert.message}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No alerts at this time</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Company Information */}
        <Card className="hover:shadow-md transition-shadow duration-300">
          <CardHeader>
            <CardTitle>Company Information</CardTitle>
            <CardDescription>
              Your company details and status
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Company Name</label>
                <p className="text-lg">{companyInfo?.company_name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Company Email</label>
                <p className="text-lg">{companyInfo?.company_email}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Status</label>
                <Badge variant="default" className="bg-green-100 text-green-800">
                  {companyInfo?.company_status}
                </Badge>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Your Role</label>
                <Badge variant="outline">
                  {customAuth.userProfile?.role}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CompanyDashboard;