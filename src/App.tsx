import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from '@/contexts/AuthContext';
import { GoogleMapsProvider } from '@/components/GoogleMapsProvider';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { queryClient } from '@/lib/queryClient';
import LandingPage from './pages/LandingPage';
import CredentialLogin from './pages/auth/CredentialLogin';
import NotFound from './pages/NotFound';
import { PublicRoute } from './components/PublicRoute';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SuperAdminRoute } from './components/SuperAdminRoute';
import { LoadingSpinner } from './components/LoadingSpinner';

// Lazy-loaded route bundles (code-splitting)
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const SetupCredentials = React.lazy(() => import('./pages/SetupCredentials'));
const CompanyDashboard = React.lazy(() => import('./pages/CompanyDashboard'));
const SuperAdminDashboard = React.lazy(() => import('./components/SuperAdminDashboard'));
const SuperAdminLayout = React.lazy(() => import('./components/SuperAdminLayout'));
const CompanyManagement = React.lazy(() => import('./components/CompanyManagement'));
const UserManagement = React.lazy(() => import('./components/UserManagement'));
const SystemSettings = React.lazy(() => import('./components/SystemSettings'));
const SecurityManagement = React.lazy(() => import('./components/SecurityManagement'));

const RouteFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <LoadingSpinner />
  </div>
);

const Protected = ({ children }: { children: React.ReactNode }) => (
  <ProtectedRoute>
    <GoogleMapsProvider>
      <Suspense fallback={<RouteFallback />}>{children}</Suspense>
    </GoogleMapsProvider>
  </ProtectedRoute>
);

const SuperAdmin = ({ children }: { children: React.ReactNode }) => (
  <SuperAdminRoute>
    <Suspense fallback={<RouteFallback />}>
      <SuperAdminLayout>{children}</SuperAdminLayout>
    </Suspense>
  </SuperAdminRoute>
);

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Router>
            <div className="min-h-screen bg-background">
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  {/* Public routes */}
                  <Route path="/" element={<PublicRoute><LandingPage /></PublicRoute>} />
                  <Route path="/login" element={<PublicRoute><CredentialLogin /></PublicRoute>} />
                  <Route path="/auth/login" element={<PublicRoute><CredentialLogin /></PublicRoute>} />
                  <Route path="/auth/credential-login" element={<PublicRoute><CredentialLogin /></PublicRoute>} />
                  <Route path="/credential-login" element={<PublicRoute><CredentialLogin /></PublicRoute>} />

                  {/* Protected routes — all share the Dashboard chrome but each module
                      lives in its own lazy-loaded chunk via Dashboard.tsx */}
                  <Route path="/setup-credentials" element={<ProtectedRoute><Suspense fallback={<RouteFallback />}><SetupCredentials /></Suspense></ProtectedRoute>} />
                  <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
                  <Route path="/company/dashboard" element={<ProtectedRoute><Suspense fallback={<RouteFallback />}><CompanyDashboard /></Suspense></ProtectedRoute>} />
                  <Route path="/users" element={<Protected><Dashboard /></Protected>} />
                  <Route path="/fleet" element={<Protected><Dashboard /></Protected>} />
                  <Route path="/drivers" element={<Protected><Dashboard /></Protected>} />
                  <Route path="/routes" element={<Protected><Dashboard /></Protected>} />
                  <Route path="/issues" element={<Protected><Dashboard /></Protected>} />
                  <Route path="/compliance" element={<Protected><Dashboard /></Protected>} />
                  <Route path="/crm" element={<Protected><Dashboard /></Protected>} />
                  <Route path="/inventory" element={<Protected><Dashboard /></Protected>} />
                  <Route path="/billing" element={<Protected><Dashboard /></Protected>} />
                  <Route path="/settings" element={<Protected><Dashboard /></Protected>} />
                  <Route path="/analytics" element={<Protected><Dashboard /></Protected>} />

                  {/* Super Admin routes */}
                  <Route path="/super-admin/dashboard" element={<SuperAdmin><SuperAdminDashboard /></SuperAdmin>} />
                  <Route path="/super-admin/companies" element={<SuperAdmin><CompanyManagement /></SuperAdmin>} />
                  <Route path="/super-admin/companies/new" element={<SuperAdmin><CompanyManagement /></SuperAdmin>} />
                  <Route path="/super-admin/users" element={<SuperAdmin><UserManagement /></SuperAdmin>} />
                  <Route path="/super-admin/security" element={<SuperAdmin><SecurityManagement /></SuperAdmin>} />
                  <Route path="/super-admin/settings" element={<SuperAdmin><SystemSettings /></SuperAdmin>} />

                  {/* Catch all route */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </div>
            <Toaster />
          </Router>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
