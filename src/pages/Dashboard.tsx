
import React, { useEffect, Suspense, lazy } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Header } from '@/components/Header';
import { MaintenanceProvider } from '@/contexts/MaintenanceContext';
import { useAuth } from '@/contexts/AuthContext';
import { AppSidebar } from '@/components/AppSidebar';
import { SidebarProvider } from '@/components/ui/sidebar';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { DashboardSkeleton, FleetSkeleton } from '@/components/skeletons/PageSkeletons';
import { canSeeNav, getRolePermissions, type NavKey } from '@/config/rolePermissions';

// Lazy-load every module so each dashboard route ships its own chunk
const DashboardOverview = lazy(() => import('@/components/DashboardOverview').then(m => ({ default: m.DashboardOverview })));
const DriverDashboard = lazy(() => import('@/components/DriverDashboard'));
const FleetManagement = lazy(() => import('@/components/FleetManagement').then(m => ({ default: m.FleetManagement })));
const ComplianceHub = lazy(() => import('@/components/ComplianceHub'));
const MISDashboard = lazy(() => import('@/components/MISDashboard').then(m => ({ default: m.MISDashboard })));
const CRMModule = lazy(() => import('@/components/CRMModule').then(m => ({ default: m.CRMModule })));
const InventoryModule = lazy(() => import('@/components/InventoryModule').then(m => ({ default: m.InventoryModule })));
const UserManagement = lazy(() => import('@/components/UserManagement'));
const BillingModule = lazy(() => import('@/components/BillingModule').then(m => ({ default: m.BillingModule })));
const DriversManagement = lazy(() => import('@/components/DriversManagement').then(m => ({ default: m.DriversManagement })));
const IssuesManagement = lazy(() => import('@/components/IssuesManagement').then(m => ({ default: m.IssuesManagement })));
const Settings = lazy(() => import('@/pages/Settings'));
const Routes = lazy(() => import('@/pages/Routes'));

const Dashboard = () => {
  const { user, userProfile, loading, customAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Redirect to login if not authenticated (supports both Supabase and custom auth)
    if (!loading && !(user || customAuth.isAuthenticated)) {
      navigate('/auth/credential-login');
      return;
    }

    // Role-based redirection for Super Admin
    if (!loading && (user || customAuth.isAuthenticated)) {
      const activeProfile = customAuth.userProfile || userProfile;
      
      // If super_admin tries to access regular dashboard, redirect to super admin dashboard
      if (activeProfile?.role === 'super_admin' && location.pathname === '/dashboard') {
        navigate('/super-admin/dashboard');
        return;
      }
    }
  }, [user, customAuth.isAuthenticated, loading, navigate, userProfile, customAuth.userProfile, location.pathname]);

  const activeProfile = customAuth.userProfile || userProfile;
  const role: string | undefined = activeProfile?.role;
  const rolePerms = getRolePermissions(role);

  // Map URL paths to NavKeys so we can gate routes against ROLE_PERMISSIONS.
  const PATH_TO_NAV: Record<string, NavKey> = {
    '/dashboard': 'dashboard',
    '/fleet': 'fleet',
    '/drivers': 'drivers',
    '/routes': 'routes',
    '/issues': 'issues',
    '/compliance': 'compliance',
    '/analytics': 'analytics',
    '/crm': 'crm',
    '/inventory': 'inventory',
    '/users': 'users',
    '/billing': 'billing',
    '/settings': 'settings',
  };

  const renderActiveModule = () => {
    const path = location.pathname;

    // Drivers always get the personal dashboard regardless of path.
    if (rolePerms.dashboardVariant === 'driver') {
      return <DriverDashboard />;
    }

    const navKey = PATH_TO_NAV[path];
    if (navKey && !canSeeNav(role, navKey)) {
      return (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <h2 className="text-xl font-semibold text-gray-900">Access restricted</h2>
          <p className="mt-2 text-gray-600">Your role does not have access to this section.</p>
        </div>
      );
    }

    switch (path) {
      case '/dashboard':
        return <DashboardOverview />;
      case '/fleet':
        return <FleetManagement />;
      case '/drivers':
        return <DriversManagement />;
      case '/routes':
        return <Routes />;
      case '/issues':
        return <IssuesManagement />;
      case '/compliance':
        return <ComplianceHub />;
      case '/analytics':
        return <MISDashboard />;
      case '/crm':
        return <CRMModule />;
      case '/inventory':
        return <InventoryModule />;
      case '/users':
        return <UserManagement />;
      case '/billing':
        return <BillingModule />;
      case '/settings':
        return <Settings />;
      default:
        return <DashboardOverview />;
    }
  };

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Don't render if not authenticated (supports both Supabase and custom auth)
  if (!(user || customAuth.isAuthenticated)) {
    return null;
  }

  return (
    <MaintenanceProvider>
      <SidebarProvider>
        <div className="flex min-h-screen w-full bg-gray-50">
          {rolePerms.nav.length > 0 && <AppSidebar />}
          <div className="flex-1 flex flex-col overflow-hidden">
            <Header />
            <main className="flex-1 overflow-y-auto p-6">
              <Suspense fallback={
                location.pathname === '/fleet' ? <FleetSkeleton /> :
                location.pathname === '/dashboard' ? <DashboardSkeleton /> :
                <div className="flex items-center justify-center py-24"><LoadingSpinner /></div>
              }>
                {renderActiveModule()}
              </Suspense>
            </main>
          </div>
        </div>
      </SidebarProvider>
    </MaintenanceProvider>
  );
};

export default Dashboard;
