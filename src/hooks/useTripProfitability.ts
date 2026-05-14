import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export interface FuelEntry {
  id: string;
  vehicle_id: string;
  dispatch_id?: string;
  fuel_quantity_liters: number;
  fuel_price_per_liter: number;
  total_fuel_cost: number;
  fueling_date: string;
  odometer_reading?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface VehicleOperatingCosts {
  id: string;
  vehicle_id: string;
  depreciation_per_km: number;
  insurance_per_day: number;
  maintenance_per_km: number;
  permit_per_day: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TripCosts {
  id: string;
  dispatch_id: string;
  material_cost: number;
  fuel_cost: number;
  driver_wage: number;
  loading_unloading_cost: number;
  toll_charges: number;
  depreciation_cost: number;
  insurance_cost: number;
  maintenance_cost: number;
  permit_cost: number;
  overhead_cost: number;
  total_direct_cost: number;
  total_indirect_cost: number;
  total_cost: number;
  created_at: string;
  updated_at: string;
}

export interface TripAnalysis {
  id: string;
  dispatch_id: string;
  selling_price: number;
  distance_km: number;
  duration_hours: number;
  total_revenue: number;
  total_cost: number;
  gross_profit: number;
  profit_margin: number;
  cost_per_km: number;
  revenue_per_km: number;
  is_profitable: boolean;
  analysis_status: string;
  created_at: string;
  updated_at: string;
}

export interface EnhancedDispatchLog {
  id: string;
  batch_number: string;
  chemical_name: string;
  quantity: number;
  unit: string;
  vehicle: string;
  driver: string;
  destination: string;
  customer: string;
  dispatch_time: string;
  eta: string;
  status: 'Pending' | 'In Transit' | 'Delivered' | 'Cancelled';
  selling_price: number;
  distance_km: number;
  duration_hours: number;
  driver_wage: number;
  loading_unloading_cost: number;
  toll_charges: number;
  profit_margin?: number;
  total_cost?: number;
  is_profitable?: boolean;
  created_at: string;
  updated_at: string;
}

export const useTripProfitability = () => {
  const { customAuth } = useAuth();
  const token = customAuth?.customSession?.sessionToken;
  const qc = useQueryClient();
  const requireToken = () => {
    if (!token) throw new Error('Authentication required');
    return token;
  };

  const fuelEntriesQuery = useQuery({
    queryKey: ['trip-prof', 'fuel-entries', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_fuel_entries', { session_token: token! });
      if (error) throw new Error(error.message);
      return (data ?? []) as FuelEntry[];
    },
  });

  const vehicleOperatingCostsQuery = useQuery({
    queryKey: ['trip-prof', 'vehicle-operating-costs', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_vehicle_operating_costs', { session_token: token! });
      if (error) throw new Error(error.message);
      return (data ?? []) as VehicleOperatingCosts[];
    },
  });

  const tripCostsQuery = useQuery({
    queryKey: ['trip-prof', 'trip-costs', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_trip_costs', { session_token: token! });
      if (error) throw new Error(error.message);
      return (data ?? []) as TripCosts[];
    },
  });

  const tripAnalysisQuery = useQuery({
    queryKey: ['trip-prof', 'trip-analysis', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_trip_analysis_data', { session_token: token! });
      if (error) throw new Error(error.message);
      return (data ?? []) as TripAnalysis[];
    },
  });

  const enhancedDispatchLogsQuery = useQuery({
    queryKey: ['trip-prof', 'enhanced-dispatch-logs', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_dispatch_logs', { session_token: token! });
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as EnhancedDispatchLog[];
    },
  });

  const fuelEntries = fuelEntriesQuery.data ?? [];
  const vehicleOperatingCosts = vehicleOperatingCostsQuery.data ?? [];
  const tripCosts = tripCostsQuery.data ?? [];
  const tripAnalysis = tripAnalysisQuery.data ?? [];
  const enhancedDispatchLogs = enhancedDispatchLogsQuery.data ?? [];

  const addFuelEntry = useMutation({
    mutationFn: async (input: Omit<FuelEntry, 'id' | 'total_fuel_cost' | 'created_at' | 'updated_at'>) => {
      const t = requireToken();
      const { error } = await rpc('create_fuel_entry', { session_token: t, input_data: input });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trip-prof', 'fuel-entries'] });
      toast.success('Fuel entry added successfully');
    },
    onError: () => toast.error('Failed to add fuel entry'),
  });

  const updateFuelEntry = useMutation({
    mutationFn: async ({ entryId, updates }: { entryId: string; updates: Partial<FuelEntry> }) => {
      const t = requireToken();
      const { error } = await rpc('update_fuel_entry', {
        session_token: t,
        entry_id: entryId,
        updated_data: updates,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trip-prof', 'fuel-entries'] });
      toast.success('Fuel entry updated successfully');
    },
    onError: () => toast.error('Failed to update fuel entry'),
  });

  const deleteFuelEntry = useMutation({
    mutationFn: async (entryId: string) => {
      const t = requireToken();
      const { error } = await rpc('delete_fuel_entry', { session_token: t, entry_id: entryId });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trip-prof', 'fuel-entries'] });
      toast.success('Fuel entry deleted successfully');
    },
    onError: () => toast.error('Failed to delete fuel entry'),
  });

  const updateVehicleOperatingCosts = useMutation({
    mutationFn: async ({ vehicleId, costs }: { vehicleId: string; costs: Partial<VehicleOperatingCosts> }) => {
      const t = requireToken();
      const { error } = await rpc('upsert_vehicle_operating_costs', {
        session_token: t,
        p_vehicle_id: vehicleId,
        input_data: costs as unknown as never,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trip-prof', 'vehicle-operating-costs'] });
      toast.success('Vehicle operating costs updated successfully');
    },
    onError: () => toast.error('Failed to update vehicle operating costs'),
  });

  const createEnhancedDispatch = useMutation({
    mutationFn: async (input: Omit<EnhancedDispatchLog, 'id' | 'created_at' | 'updated_at'>) => {
      const t = requireToken();
      const { error } = await rpc('create_dispatch_log', { session_token: t, input_data: input });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trip-prof'] });
      toast.success('Dispatch created successfully');
    },
    onError: () => toast.error('Failed to create dispatch'),
  });

  const calculateTripProfitability = useMutation({
    mutationFn: async (dispatchId: string) => {
      const { error } = await rpc('calculate_trip_profitability', { p_dispatch_id: dispatchId });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trip-prof'] });
      toast.success('Trip profitability calculated successfully');
    },
    onError: () => toast.error('Failed to calculate trip profitability'),
  });

  const bulkCalculateProfitability = async (dispatchIds?: string[]) => {
    if (!token) {
      toast.error('Authentication required');
      return { success: false, results: [] as Array<{ success?: boolean }> };
    }
    try {
      const { data, error } = await rpc('bulk_calculate_trip_profitability', {
        session_token: token,
        dispatch_ids: dispatchIds || null,
      });
      if (error) throw new Error(error.message);
      const results = (data ?? []) as Array<{ success?: boolean }>;
      const successCount = results.filter((r) => r.success).length;
      const totalCount = results.length;
      if (successCount === totalCount) {
        toast.success(`Successfully calculated profitability for ${successCount} dispatch(es)`);
      } else {
        toast.warning(`Calculated ${successCount}/${totalCount} dispatches. Some failed.`);
      }
      qc.invalidateQueries({ queryKey: ['trip-prof'] });
      return { success: true, results };
    } catch (e) {
      console.error(e);
      toast.error('Failed to calculate bulk profitability');
      return { success: false, results: [] as Array<{ success?: boolean }> };
    }
  };

  return {
    fuelEntries,
    vehicleOperatingCosts,
    tripCosts,
    tripAnalysis,
    enhancedDispatchLogs,
    loading:
      fuelEntriesQuery.isLoading ||
      vehicleOperatingCostsQuery.isLoading ||
      tripCostsQuery.isLoading ||
      tripAnalysisQuery.isLoading ||
      enhancedDispatchLogsQuery.isLoading,
    addFuelEntry: addFuelEntry.mutateAsync,
    updateFuelEntry: (entryId: string, updates: Partial<FuelEntry>) =>
      updateFuelEntry.mutateAsync({ entryId, updates }),
    deleteFuelEntry: deleteFuelEntry.mutateAsync,
    updateVehicleOperatingCosts: (vehicleId: string, costs: Partial<VehicleOperatingCosts>) =>
      updateVehicleOperatingCosts.mutateAsync({ vehicleId, costs }),
    createEnhancedDispatch: createEnhancedDispatch.mutateAsync,
    calculateTripProfitability: calculateTripProfitability.mutateAsync,
    bulkCalculateProfitability,
    getTripAnalysisForDispatch: (dispatchId: string) =>
      tripAnalysis.find((a) => a.dispatch_id === dispatchId),
    getTripCostsForDispatch: (dispatchId: string) =>
      tripCosts.find((c) => c.dispatch_id === dispatchId),
    getVehicleOperatingCosts: (vehicleId: string) =>
      vehicleOperatingCosts.find((c) => c.vehicle_id === vehicleId),
    getFuelEntriesForVehicle: (vehicleId: string) =>
      fuelEntries.filter((e) => e.vehicle_id === vehicleId),
    getFuelEntriesForDispatch: (dispatchId: string) =>
      fuelEntries.filter((e) => e.dispatch_id === dispatchId),
    refetch: () => qc.invalidateQueries({ queryKey: ['trip-prof'] }),
  };
};
