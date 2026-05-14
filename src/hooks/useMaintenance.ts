import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export interface MaintenanceRecord {
  id: string;
  vehicle_id: string;
  maintenance_type: 'preventive' | 'corrective' | 'emergency' | 'inspection';
  maintenance_date: string;
  cost: number;
  description?: string;
  downtime_hours?: number;
  odometer_reading?: number;
  next_due_date?: string;
  service_provider?: string;
  parts_replaced?: string[];
  labor_cost?: number;
  parts_cost?: number;
  performed_by?: string;
  company_id?: string;
  created_at: string;
  updated_at: string;
}

export const useMaintenance = () => {
  const { customAuth } = useAuth();
  const token = customAuth?.customSession?.sessionToken;
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['maintenance-records', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_maintenance_records', { session_token: token! });
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as MaintenanceRecord[];
    },
  });

  const maintenanceRecords = query.data ?? [];

  const createMutation = useMutation({
    mutationFn: async (
      recordData: Omit<MaintenanceRecord, 'id' | 'created_at' | 'updated_at' | 'company_id' | 'performed_by'>,
    ) => {
      if (!token) throw new Error('Authentication required');
      const { data, error } = await rpc('create_maintenance_record', {
        session_token: token,
        input_data: recordData as unknown as never,
      });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance-records'] });
      toast.success('Maintenance record created successfully');
    },
    onError: () => toast.error('Failed to create maintenance record'),
  });

  const getMaintenanceStats = useCallback(() => {
    if (maintenanceRecords.length === 0) {
      return {
        totalCost: 0,
        preventiveCost: 0,
        correctiveCost: 0,
        emergencyCost: 0,
        preventiveRatio: 0,
        avgDowntime: 0,
        totalEvents: 0,
        recentEvents: 0,
      };
    }
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const totalCost = maintenanceRecords.reduce((s, r) => s + Number(r.cost), 0);
    const sumBy = (t: MaintenanceRecord['maintenance_type']) =>
      maintenanceRecords.filter((r) => r.maintenance_type === t).reduce((s, r) => s + Number(r.cost), 0);
    const preventiveCost = sumBy('preventive');
    const correctiveCost = sumBy('corrective');
    const emergencyCost = sumBy('emergency');
    const recentEvents = maintenanceRecords.filter(
      (r) => new Date(r.maintenance_date) >= thirtyDaysAgo,
    ).length;
    const totalDowntime = maintenanceRecords.reduce(
      (s, r) => s + (Number(r.downtime_hours) || 0),
      0,
    );
    return {
      totalCost,
      preventiveCost,
      correctiveCost,
      emergencyCost,
      preventiveRatio: totalCost > 0 ? (preventiveCost / totalCost) * 100 : 0,
      avgDowntime: maintenanceRecords.length > 0 ? totalDowntime / maintenanceRecords.length : 0,
      totalEvents: maintenanceRecords.length,
      recentEvents,
    };
  }, [maintenanceRecords]);

  const getRecordsByVehicle = useCallback(
    (vehicleId: string) => maintenanceRecords.filter((r) => r.vehicle_id === vehicleId),
    [maintenanceRecords],
  );

  const getUpcomingMaintenance = useCallback(() => {
    const now = new Date();
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return maintenanceRecords.filter((r) => {
      if (!r.next_due_date) return false;
      const d = new Date(r.next_due_date);
      return d >= now && d <= sevenDaysLater;
    });
  }, [maintenanceRecords]);

  const getOverdueMaintenance = useCallback(() => {
    const now = new Date();
    return maintenanceRecords.filter((r) => r.next_due_date && new Date(r.next_due_date) < now);
  }, [maintenanceRecords]);

  return {
    maintenanceRecords,
    loading: query.isLoading,
    createMaintenanceRecord: createMutation.mutateAsync,
    getMaintenanceStats,
    getRecordsByVehicle,
    getUpcomingMaintenance,
    getOverdueMaintenance,
    refetch: query.refetch,
  };
};
