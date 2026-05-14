import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export interface ChemicalInventory {
  id: string;
  name: string;
  chemical_formula?: string;
  batch_number: string;
  quantity: number;
  unit: string;
  location: string;
  expiry_date: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Expiring Soon';
  hazard_class: string;
  temperature?: string;
  supplier: string;
  min_threshold: number;
  cost_per_unit: number;
  created_at: string;
  updated_at: string;
}

export interface DispatchLog {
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
  selling_price?: number;
  distance_km?: number;
  duration_hours?: number;
  driver_wage?: number;
  loading_unloading_cost?: number;
  toll_charges?: number;
  profit_margin?: number;
  total_cost?: number;
  is_profitable?: boolean;
  created_at: string;
  updated_at: string;
}

export interface Driver {
  id: string;
  first_name: string;
  last_name: string;
  employee_id?: string;
  status: string;
}

export interface Vehicle {
  id: string;
  vehicle_id: string;
  make?: string;
  model?: string;
  license_plate?: string;
  status: string;
  driver_id?: string;
}

export const useInventory = () => {
  const { customAuth } = useAuth();
  const token = customAuth?.customSession?.sessionToken;
  const qc = useQueryClient();
  const requireToken = () => {
    if (!token) throw new Error('Authentication required');
    return token;
  };

  const chemicalsQuery = useQuery({
    queryKey: ['inventory', 'chemicals', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_chemical_inventory', { session_token: token! });
      if (error) throw new Error(error.message);
      const rows = Array.isArray(data) ? data : [];
      return rows.map((item) => ({
        ...item,
        status: item.status as ChemicalInventory['status'],
      })) as unknown as ChemicalInventory[];
    },
  });

  const dispatchLogsQuery = useQuery({
    queryKey: ['inventory', 'dispatch-logs', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_dispatch_logs', { session_token: token! });
      if (error) throw new Error(error.message);
      const rows = Array.isArray(data) ? data : [];
      return rows.map((item) => ({
        ...item,
        status: item.status as DispatchLog['status'],
      })) as unknown as DispatchLog[];
    },
  });

  const driversQuery = useQuery({
    queryKey: ['inventory', 'drivers', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_drivers', { session_token: token! });
      if (error) throw new Error(error.message);
      const rows = Array.isArray(data) ? data : [];
      return rows
        .filter((d) => d.status === 'active')
        .map((d) => ({
          id: d.id,
          first_name: d.first_name,
          last_name: d.last_name,
          employee_id: d.employee_id ?? undefined,
          status: d.status,
        })) as Driver[];
    },
  });

  const vehiclesQuery = useQuery({
    queryKey: ['inventory', 'vehicles', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_vehicles', { session_token: token! });
      if (error) throw new Error(error.message);
      const rows = Array.isArray(data) ? data : [];
      return rows.map((v) => ({
        id: v.id,
        vehicle_id: v.vehicle_id,
        make: v.make ?? undefined,
        model: v.model ?? undefined,
        license_plate: v.license_plate ?? undefined,
        status: v.status,
        driver_id: v.driver_id ?? undefined,
      })) as Vehicle[];
    },
  });

  const updateChemicalStock = useMutation({
    mutationFn: async ({ id, newQuantity }: { id: string; newQuantity: number }) => {
      const t = requireToken();
      const { error } = await rpc('update_chemical_inventory', {
        session_token: t,
        inventory_id: id,
        input_data: {
          quantity: newQuantity,
          status: newQuantity <= 0 ? 'Out of Stock' : 'In Stock',
        } as unknown as never,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory', 'chemicals'] });
      toast.success('Stock updated successfully');
    },
    onError: () => toast.error('Failed to update stock'),
  });

  const updateDispatchStatusMutation = useMutation({
    mutationFn: async ({ id, newStatus }: { id: string; newStatus: DispatchLog['status'] }) => {
      const t = requireToken();
      const { data, error } = await rpc('update_dispatch_status', {
        session_token: t,
        dispatch_id: id,
        new_status: newStatus,
      });
      if (error) throw new Error(error.message);
      if (!data) throw new Error('No data returned');
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory', 'dispatch-logs'] });
      toast.success('Dispatch status updated successfully');
    },
    onError: () => toast.error('Failed to update dispatch status'),
  });

  const createDispatch = useMutation({
    mutationFn: async (input: Omit<DispatchLog, 'id' | 'created_at' | 'updated_at'>) => {
      const t = requireToken();
      const { error } = await rpc('create_dispatch_log', { session_token: t, input_data: input });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory', 'dispatch-logs'] });
      toast.success('Dispatch created successfully');
    },
    onError: () => toast.error('Failed to create dispatch'),
  });

  const addChemical = useMutation({
    mutationFn: async (input: Omit<ChemicalInventory, 'id' | 'created_at' | 'updated_at'>) => {
      const t = requireToken();
      const { error } = await rpc('create_chemical_inventory', {
        session_token: t,
        input_data: input as unknown as never,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory', 'chemicals'] });
      toast.success('Chemical added successfully');
    },
    onError: () => toast.error('Failed to add chemical'),
  });

  const updateChemical = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<ChemicalInventory> }) => {
      const t = requireToken();
      const { error } = await rpc('update_chemical_inventory', {
        session_token: t,
        inventory_id: id,
        input_data: updates as unknown as never,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory', 'chemicals'] });
      toast.success('Chemical updated successfully');
    },
    onError: () => toast.error('Failed to update chemical'),
  });

  return {
    chemicalInventory: chemicalsQuery.data ?? [],
    dispatchLogs: dispatchLogsQuery.data ?? [],
    drivers: driversQuery.data ?? [],
    vehicles: vehiclesQuery.data ?? [],
    loading:
      chemicalsQuery.isLoading ||
      dispatchLogsQuery.isLoading ||
      driversQuery.isLoading ||
      vehiclesQuery.isLoading,
    updateChemicalStock: (id: string, newQuantity: number) =>
      updateChemicalStock.mutateAsync({ id, newQuantity }),
    updateDispatchStatus: (id: string, newStatus: DispatchLog['status']) =>
      updateDispatchStatusMutation.mutateAsync({ id, newStatus }),
    createDispatch: (input: Omit<DispatchLog, 'id' | 'created_at' | 'updated_at'>) =>
      createDispatch.mutateAsync(input),
    addChemical: (input: Omit<ChemicalInventory, 'id' | 'created_at' | 'updated_at'>) =>
      addChemical.mutateAsync(input),
    updateChemical: (id: string, updates: Partial<ChemicalInventory>) =>
      updateChemical.mutateAsync({ id, updates }),
    refetch: () => qc.invalidateQueries({ queryKey: ['inventory'] }),
  };
};
