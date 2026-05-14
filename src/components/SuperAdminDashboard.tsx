import React, { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Building2, Users, TrendingUp, Shield, DollarSign, Activity, BarChart3, PieChart } from 'lucide-react';
import { useCompanyAnalytics } from '@/hooks/useCompanyAnalytics';
import { useFinancialTrends } from '@/hooks/useFinancialTrends';
import { useGrowthMetrics } from '@/hooks/useGrowthMetrics';
import { AreaChart, Area, BarChart, Bar, PieChart as RePieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const SuperAdminDashboard = () => {
  const { analytics, loading } = useCompanyAnalytics();
  const { trends, loading: trendsLoading } = useFinancialTrends();
  const { metrics: growthMetricsData, loading: metricsLoading } = useGrowthMetrics();

  // Calculate aggregate metrics
  const totalCompanies = analytics.length;
  const totalRevenue = analytics.reduce((sum, company) => sum + Number(company.total_revenue), 0);
  const totalUsers = analytics.reduce((sum, company) => sum + Number(company.active_users), 0);
  const avgComplianceScore = analytics.length > 0 
    ? analytics.reduce((sum, company) => sum + Number(company.compliance_score), 0) / analytics.length 
    : 0;
  const totalFleet = analytics.reduce((sum, company) => sum + Number(company.fleet_count), 0);

  // Use real financial trend data
  const financialTrend = useMemo(() => {
    return trends.map(trend => ({
      month: trend.month,
      revenue: Number(trend.revenue),
      expenses: Number(trend.expenses),
      profit: Number(trend.profit),
    }));
  }, [trends]);

  // Company distribution by partner type
  const partnerTypeDistribution = useMemo(() => {
    const distribution = analytics.reduce((acc, company) => {
      const type = company.company_name.includes('Transport') ? 'Transport' : 
                   company.company_name.includes('Logistics') ? 'Logistics' : 
                   'Chemical';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return Object.entries(distribution).map(([name, value]) => ({ name, value }));
  }, [analytics]);

  // Revenue by company
  const revenueByCompany = useMemo(() => {
    return analytics
      .slice(0, 6)
      .map(company => ({
        name: company.company_name.split(' ')[0],
        revenue: Number(company.total_revenue) / 100000,
        users: Number(company.active_users),
      }));
  }, [analytics]);

  // Use real growth metrics
  const growthMetrics = useMemo(() => {
    return growthMetricsData.map(metric => ({
      metric: metric.metric,
      current: Number(metric.current_value),
      previous: Number(metric.previous_value),
      change: Number(metric.change_percentage),
    }));
  }, [growthMetricsData]);

  const COLORS = [
    'hsl(var(--chart-primary))',
    'hsl(var(--chart-secondary))',
    'hsl(var(--chart-accent))',
    'hsl(var(--chart-indigo))'
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Super Admin Dashboard</h1>
        <p className="text-gray-600">Manage all companies and system-wide operations</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Companies</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCompanies}</div>
            <p className="text-xs text-muted-foreground">
              {growthMetrics.find(m => m.metric === 'Companies')?.change.toFixed(1) || 0}% from last month
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{(totalRevenue / 100000).toFixed(1)}L</div>
            <p className="text-xs text-muted-foreground">
              {growthMetrics.find(m => m.metric === 'Revenue')?.change.toFixed(1) || 0}% from last month
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              {growthMetrics.find(m => m.metric === 'Users')?.change.toFixed(1) || 0}% from last month
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Compliance Score</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgComplianceScore.toFixed(0)}%</div>
            <p className="text-xs text-muted-foreground">Average across all companies</p>
          </CardContent>
        </Card>
      </div>

      {/* Company Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="hover:shadow-md transition-shadow duration-300">
          <CardHeader>
            <CardTitle>Company Performance</CardTitle>
            <CardDescription>Top performing companies by revenue</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {loading ? (
                <div className="flex items-center justify-center p-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                </div>
              ) : analytics.length > 0 ? (
                analytics.slice(0, 4).map((company, index) => (
                  <div key={company.company_id} className="flex items-center justify-between p-3 border rounded-lg hover:border-primary hover:shadow-sm transition-all duration-200 cursor-pointer">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <Building2 className="w-4 h-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium">{company.company_name}</p>
                        <p className="text-sm text-gray-500">₹{(Number(company.total_revenue) / 100000).toFixed(1)}L</p>
                      </div>
                    </div>
                    <Badge className="bg-green-100 text-green-800">
                      active
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-center text-gray-500 py-8">No companies found</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow duration-300">
          <CardHeader>
            <CardTitle>System Health</CardTitle>
            <CardDescription>Overall system metrics and alerts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium">Database Performance</p>
                  <p className="text-sm text-gray-500">Query response time</p>
                </div>
                <Badge className="bg-green-100 text-green-800">
                  98ms avg
                </Badge>
              </div>
              
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium">API Uptime</p>
                  <p className="text-sm text-gray-500">Last 30 days</p>
                </div>
                <Badge className="bg-green-100 text-green-800">
                  99.9%
                </Badge>
              </div>
              
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium">Security Alerts</p>
                  <p className="text-sm text-gray-500">Active incidents</p>
                </div>
                <Badge variant="secondary">
                  0 Active
                </Badge>
              </div>
              
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium">Compliance Issues</p>
                  <p className="text-sm text-gray-500">Requires attention</p>
                </div>
                <Badge variant="destructive">
                  3 Issues
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Financial Trends */}
      <Card className="hover:shadow-md transition-shadow duration-300">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Financial Trends
          </CardTitle>
          <CardDescription>Revenue, expenses, and profit over the last 6 months</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            {trendsLoading ? (
              <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : (
            <AreaChart data={financialTrend}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--chart-primary))" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="hsl(var(--chart-primary))" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--chart-success))" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="hsl(var(--chart-success))" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--chart-danger))" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="hsl(var(--chart-danger))" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="month" className="text-sm" />
              <YAxis className="text-sm" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))', 
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '6px'
                }}
                formatter={(value: number) => `₹${(value / 100000).toFixed(1)}L`}
              />
              <Legend />
              <Area type="monotone" dataKey="revenue" stroke="hsl(var(--chart-primary))" fillOpacity={1} fill="url(#colorRevenue)" name="Revenue" strokeWidth={2} />
              <Area type="monotone" dataKey="expenses" stroke="hsl(var(--chart-danger))" fillOpacity={1} fill="url(#colorExpenses)" name="Expenses" strokeWidth={2} />
              <Area type="monotone" dataKey="profit" stroke="hsl(var(--chart-success))" fillOpacity={1} fill="url(#colorProfit)" name="Profit" strokeWidth={2} />
            </AreaChart>
            )}
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue by Company */}
        <Card className="hover:shadow-md transition-shadow duration-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Revenue by Company
            </CardTitle>
            <CardDescription>Top performing companies and their user base</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={revenueByCompany}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px'
                  }}
                  formatter={(value: number, name: string) => 
                    name === 'revenue' ? `₹${value.toFixed(1)}L` : `${value} users`
                  }
                />
                <Legend />
                <Bar dataKey="revenue" fill="hsl(var(--chart-primary))" name="Revenue (₹L)" radius={[8, 8, 0, 0]} />
                <Bar dataKey="users" fill="hsl(var(--chart-secondary))" name="Users" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Company Distribution */}
        <Card className="hover:shadow-md transition-shadow duration-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="w-5 h-5" />
              Company Distribution
            </CardTitle>
            <CardDescription>Companies by partner type</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <RePieChart>
                <Pie
                  data={partnerTypeDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {partnerTypeDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px'
                  }}
                />
              </RePieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Growth Metrics */}
      <Card className="hover:shadow-md transition-shadow duration-300">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Growth Metrics
          </CardTitle>
          <CardDescription>Month-over-month growth comparison</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {metricsLoading ? (
              <div className="col-span-4 flex items-center justify-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : (
              growthMetrics.map((metric) => {
                const isPositive = metric.change >= 0;
                const changeIcon = isPositive ? TrendingUp : Activity;
                const Icon = changeIcon;
                
                return (
                  <Card key={metric.metric} className="relative overflow-hidden border-2 hover:border-primary/50 transition-colors">
                    <Badge 
                      variant={isPositive ? 'default' : 'destructive'} 
                      className="absolute top-3 right-3 text-xs px-2.5 py-1 flex items-center gap-1 whitespace-nowrap z-10 font-semibold"
                    >
                      <Icon className="w-3 h-3" />
                      {isPositive ? '+' : ''}{metric.change.toFixed(1)}%
                    </Badge>
                    <CardContent className="p-6">
                      <div className="space-y-5">
                        {/* Metric Name and Current Value */}
                        <div className="space-y-3 pr-28">
                          <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide truncate">
                            {metric.metric}
                          </p>
                          <div className="text-4xl font-bold tracking-tight">
                            {metric.metric === 'Revenue' ? `₹${metric.current.toFixed(1)}L` : metric.current}
                          </div>
                        </div>

                        {/* Divider */}
                        <div className="border-t" />

                        {/* Previous Value Comparison */}
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground font-medium">Previous Period</span>
                          <span className="font-semibold">
                            {metric.metric === 'Revenue' ? `₹${metric.previous.toFixed(1)}L` : metric.previous}
                          </span>
                        </div>

                        {/* Growth Indicator with Progress Bar */}
                        <div className="space-y-2.5">
                          <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground font-medium">Growth Rate</span>
                            <span className={`font-semibold ${isPositive ? 'text-primary' : 'text-destructive'}`}>
                              {Math.abs(metric.change).toFixed(1)}%
                            </span>
                          </div>
                          <div className="relative">
                            <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                              <div 
                                className={`h-3 rounded-full transition-all duration-500 ${
                                  isPositive ? 'bg-primary' : 'bg-destructive'
                                }`}
                                style={{ 
                                  width: `${Math.min(Math.abs(metric.change), 100)}%` 
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Key Financial Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-2 hover:shadow-lg hover:border-primary/50 transition-all duration-300 cursor-pointer">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Fleet Size</CardTitle>
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <DollarSign className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-4xl font-bold tracking-tight">{totalFleet}</div>
            <p className="text-sm text-muted-foreground">Across all companies</p>
            <div className="flex items-center gap-2 text-sm font-medium text-green-600 bg-green-50 dark:bg-green-950/20 px-3 py-2 rounded-md">
              <TrendingUp className="w-4 h-4" />
              <span>{growthMetrics.find(m => m.metric === 'Fleet')?.change.toFixed(1) || 0}% from last month</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 hover:shadow-lg hover:border-primary/50 transition-all duration-300 cursor-pointer">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg Revenue/Company</CardTitle>
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-4xl font-bold tracking-tight">
              ₹{totalCompanies > 0 ? ((totalRevenue / totalCompanies) / 100000).toFixed(1) : 0}L
            </div>
            <p className="text-sm text-muted-foreground">Per company average</p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="font-medium">{totalCompanies}</span>
              <span>active companies</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 hover:shadow-lg hover:border-primary/50 transition-all duration-300 cursor-pointer">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active User Rate</CardTitle>
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Users className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-4xl font-bold tracking-tight">
              {totalCompanies > 0 ? (totalUsers / totalCompanies).toFixed(1) : 0}
            </div>
            <p className="text-sm text-muted-foreground">Users per company</p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="font-medium">{totalUsers}</span>
              <span>total users</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SuperAdminDashboard;