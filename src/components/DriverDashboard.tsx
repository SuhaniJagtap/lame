import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Truck,
  Navigation,
  AlertTriangle,
  FileText,
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  ArrowRight,
  Gauge,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useIssues } from '@/hooks/useIssues';
import { useInventory } from '@/hooks/useInventory';
import { useComplianceDocuments } from '@/hooks/useComplianceDocuments';

/**
 * Personal dashboard for the `driver` role — redesigned for clarity.
 * Shows assigned vehicle, active route, personal issues, and documents.
 */
export const DriverDashboard: React.FC = () => {
  const { customAuth, userProfile } = useAuth();
  const profile = customAuth.userProfile || userProfile;
  const driverName: string | undefined = profile?.name;
  const driverId: string | undefined = profile?.id;

  const { issues, loading: issuesLoading } = useIssues();
  const { vehicles, dispatchLogs, loading: inventoryLoading } = useInventory();
  const { documents, loading: complianceLoading } = useComplianceDocuments();

  const myVehicle = useMemo(
    () => vehicles?.find((v: any) =>
      v.assigned_driver_id === driverId ||
      v.driver_id === driverId ||
      (driverName && v.driver_name === driverName)
    ),
    [vehicles, driverId, driverName]
  );

  const myActiveRoute = useMemo(
    () => dispatchLogs?.find((d: any) => {
      const mine = d.driver_id === driverId || (driverName && d.driver_name === driverName);
      const active = d.status && !['Delivered', 'Cancelled', 'Completed'].includes(d.status);
      return mine && active;
    }),
    [dispatchLogs, driverId, driverName]
  );

  const myIssues = useMemo(
    () => (issues || []).filter(i =>
      i.assigned_to === driverId ||
      (driverName && (i.assigned_to === driverName || i.driver_name === driverName))
    ),
    [issues, driverId, driverName]
  );

  const myDocuments = useMemo(
    () => (documents || []).filter((d: any) =>
      d.uploaded_by === driverId ||
      d.driver_id === driverId ||
      (myVehicle && d.vehicle_id === myVehicle.id)
    ),
    [documents, driverId, myVehicle]
  );

  const expiringDocs = useMemo(
    () => myDocuments.filter((d: any) => {
      if (!d.expiry_date) return false;
      const days = (new Date(d.expiry_date).getTime() - Date.now()) / 86400000;
      return days < 30;
    }).length,
    [myDocuments]
  );

  const loading = issuesLoading || inventoryLoading || complianceLoading;
  const initials = (driverName ?? 'D').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  const stats = [
    { label: 'Active Route', value: myActiveRoute ? '1' : '0', icon: Navigation, tone: 'text-emerald-600 bg-emerald-50' },
    { label: 'Open Issues', value: String(myIssues.length), icon: AlertTriangle, tone: 'text-orange-600 bg-orange-50' },
    { label: 'Documents', value: String(myDocuments.length), icon: FileText, tone: 'text-violet-600 bg-violet-50' },
    { label: 'Expiring Soon', value: String(expiringDocs), icon: Clock, tone: 'text-rose-600 bg-rose-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-6 text-white shadow-lg">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-white/5 blur-2xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/20 text-lg font-semibold backdrop-blur">
              {initials}
            </div>
            <div>
              <p className="text-sm text-white/80">{today}</p>
              <h1 className="text-2xl font-bold sm:text-3xl">Welcome back, {driverName ?? 'Driver'}</h1>
              <p className="text-sm text-white/80">Here's a quick look at your day</p>
            </div>
          </div>
          <Badge className="w-fit border-white/30 bg-white/15 text-white hover:bg-white/20">
            <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> On Duty
          </Badge>
        </div>
      </div>

      {/* Stat row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} className="border-gray-200/70 shadow-sm transition hover:shadow-md">
            <CardContent className="flex items-center gap-3 p-4">
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${tone}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
                <p className="text-2xl font-semibold text-gray-900">{value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Assigned vehicle */}
        <Card className="overflow-hidden border-gray-200/70 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between border-b bg-gray-50/50 py-3">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-blue-600" />
              <CardTitle className="text-base">Assigned Vehicle</CardTitle>
            </div>
            {myVehicle && (
              <Badge variant="secondary" className="capitalize">{(myVehicle as any).status ?? 'unknown'}</Badge>
            )}
          </CardHeader>
          <CardContent className="p-5">
            {myVehicle ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-500">Registration</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {(myVehicle as any).registration_number || (myVehicle as any).vehicle_number || 'Vehicle'}
                  </p>
                  <p className="text-sm text-gray-600">
                    {(myVehicle as any).make} {(myVehicle as any).model}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 border-t pt-4">
                  <div className="flex items-center gap-2">
                    <Gauge className="h-4 w-4 text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Fuel</p>
                      <p className="text-sm font-medium">{(myVehicle as any).fuel_level ?? '—'}{(myVehicle as any).fuel_level ? '%' : ''}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Location</p>
                      <p className="truncate text-sm font-medium">{(myVehicle as any).current_location ?? '—'}</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={Truck}
                title={loading ? 'Loading…' : 'No vehicle assigned'}
                hint={loading ? '' : 'Contact your fleet manager to get assigned a vehicle.'}
              />
            )}
          </CardContent>
        </Card>

        {/* Active route */}
        <Card className="overflow-hidden border-gray-200/70 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between border-b bg-gray-50/50 py-3">
            <div className="flex items-center gap-2">
              <Navigation className="h-5 w-5 text-emerald-600" />
              <CardTitle className="text-base">Active Route</CardTitle>
            </div>
            {myActiveRoute && <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">{(myActiveRoute as any).status}</Badge>}
          </CardHeader>
          <CardContent className="p-5">
            {myActiveRoute ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center pt-1">
                    <div className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                    <div className="my-1 h-8 w-px bg-gray-300" />
                    <div className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  </div>
                  <div className="flex-1 space-y-3">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-gray-500">From</p>
                      <p className="text-sm font-medium text-gray-900">{(myActiveRoute as any).origin ?? '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wide text-gray-500">To</p>
                      <p className="text-sm font-medium text-gray-900">{(myActiveRoute as any).destination ?? '—'}</p>
                    </div>
                  </div>
                </div>
                <Button variant="outline" size="sm" className="w-full">
                  View Route Details <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            ) : (
              <EmptyState
                icon={Navigation}
                title={loading ? 'Loading…' : 'No active route'}
                hint={loading ? '' : "You're all caught up. New routes will appear here."}
              />
            )}
          </CardContent>
        </Card>

        {/* My issues */}
        <Card className="overflow-hidden border-gray-200/70 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between border-b bg-gray-50/50 py-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              <CardTitle className="text-base">My Open Issues</CardTitle>
            </div>
            <Badge variant="outline">{myIssues.length}</Badge>
          </CardHeader>
          <CardContent className="p-0">
            {myIssues.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={CheckCircle2}
                  title={loading ? 'Loading…' : 'No open issues'}
                  hint={loading ? '' : 'Great — nothing needs your attention right now.'}
                />
              </div>
            ) : (
              <ul className="divide-y">
                {myIssues.slice(0, 5).map(i => (
                  <li key={i.id} className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-gray-50">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900">{i.issue_type}</p>
                      <p className="line-clamp-1 text-xs text-gray-500">{i.description}</p>
                    </div>
                    <Badge variant="outline" className="shrink-0 capitalize">{i.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* My compliance documents */}
        <Card className="overflow-hidden border-gray-200/70 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between border-b bg-gray-50/50 py-3">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-violet-600" />
              <CardTitle className="text-base">My Documents</CardTitle>
            </div>
            <Badge variant="outline">{myDocuments.length}</Badge>
          </CardHeader>
          <CardContent className="p-0">
            {myDocuments.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={FileText}
                  title={loading ? 'Loading…' : 'No documents on file'}
                  hint={loading ? '' : 'Upload your license and certifications via Compliance.'}
                />
              </div>
            ) : (
              <ul className="divide-y">
                {myDocuments.slice(0, 5).map((d: any) => {
                  const expiry = d.expiry_date ? new Date(d.expiry_date) : null;
                  const expired = expiry ? expiry < new Date() : false;
                  const expiringSoon = expiry && !expired && (expiry.getTime() - Date.now()) / 86400000 < 30;
                  return (
                    <li key={d.id} className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-gray-50">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-900">{d.type || d.file_name}</p>
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <Calendar className="h-3 w-3" />
                          {expiry ? expiry.toLocaleDateString() : 'No expiry'}
                        </div>
                      </div>
                      <Badge
                        variant={expired ? 'destructive' : 'secondary'}
                        className={expiringSoon ? 'bg-amber-100 text-amber-800 hover:bg-amber-100' : ''}
                      >
                        {expired ? 'Expired' : expiringSoon ? 'Expiring' : (d.status || 'Valid')}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const EmptyState: React.FC<{ icon: React.ElementType; title: string; hint?: string }> = ({ icon: Icon, title, hint }) => (
  <div className="flex flex-col items-center justify-center py-6 text-center">
    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
      <Icon className="h-5 w-5 text-gray-400" />
    </div>
    <p className="text-sm font-medium text-gray-700">{title}</p>
    {hint && <p className="mt-1 max-w-xs text-xs text-gray-500">{hint}</p>}
  </div>
);

export default DriverDashboard;
