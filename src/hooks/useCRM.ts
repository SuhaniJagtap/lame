import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { rpc } from '@/lib/rpc';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface Customer {
  id: string;
  name: string;
  contact_person: string;
  phone?: string;
  email?: string;
  location?: string;
  status: string;
  last_order_date?: string;
  total_orders: number;
  revenue: number;
  rating: number;
  created_at: string;
  updated_at: string;
}

export interface SupportTicket {
  id: string;
  ticket_number: string;
  customer_id?: string;
  customer_name: string;
  subject: string;
  status: string;
  priority: string;
  category: string;
  assignee?: string;
  created_at: string;
  updated_at: string;
}

export interface CustomerInteraction {
  id: string;
  customer_id?: string;
  customer_name: string;
  interaction_type: string;
  subject: string;
  notes?: string;
  duration_minutes?: number;
  assignee?: string;
  created_at: string;
}

export interface Order {
  id: string;
  customer_id: string;
  order_number: string;
  total_amount: number;
  priority: string;
  expected_delivery?: string;
  notes?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  item_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at: string;
}

export const useCRM = () => {
  const { customAuth } = useAuth();
  const token = customAuth?.customSession?.sessionToken;
  const { toast } = useToast();
  const qc = useQueryClient();

  const customersQuery = useQuery({
    queryKey: ['crm', 'customers', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_customers', { session_token: token! });
      if (error) throw new Error(error.message);
      return (Array.isArray(data) ? data : []) as Customer[];
    },
  });

  const ticketsQuery = useQuery({
    queryKey: ['crm', 'tickets', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_support_tickets', { session_token: token! });
      if (error) throw new Error(error.message);
      return (Array.isArray(data) ? data : []) as SupportTicket[];
    },
  });

  const interactionsQuery = useQuery({
    queryKey: ['crm', 'interactions', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_customer_interactions', { session_token: token! });
      if (error) throw new Error(error.message);
      return (Array.isArray(data) ? data : []) as CustomerInteraction[];
    },
  });

  const ordersQuery = useQuery({
    queryKey: ['crm', 'orders', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_orders', { session_token: token! });
      if (error) throw new Error(error.message);
      return (Array.isArray(data) ? data : []) as Order[];
    },
  });

  const requireToken = () => {
    if (!token) throw new Error('Authentication required');
    return token;
  };

  const createCustomer = useMutation({
    mutationFn: async (input: Omit<Customer, 'id' | 'created_at' | 'updated_at'>) => {
      const t = requireToken();
      const { data, error } = await rpc('create_customer', {
        session_token: t,
        input_data: input as unknown as never,
      });
      if (error) throw new Error(error.message);
      return (Array.isArray(data) ? data[0] : data) as Customer;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['crm', 'customers'] });
      toast({ title: 'Success', description: 'Customer created successfully' });
    },
    onError: () =>
      toast({ title: 'Error', description: 'Failed to create customer', variant: 'destructive' }),
  });

  const updateCustomer = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Customer> }) => {
      const t = requireToken();
      const { data, error } = await rpc('update_customer', {
        session_token: t,
        customer_id: id,
        input_data: updates as unknown as never,
      });
      if (error) throw new Error(error.message);
      return (Array.isArray(data) ? data[0] : data) as Customer;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['crm', 'customers'] });
      toast({ title: 'Success', description: 'Customer updated successfully' });
    },
    onError: () =>
      toast({ title: 'Error', description: 'Failed to update customer', variant: 'destructive' }),
  });

  const createOrder = useMutation({
    mutationFn: async (orderData: {
      customer_id: string;
      total_amount: number;
      priority: string;
      expected_delivery?: string;
      notes?: string;
      items: Array<{ item_name: string; quantity: number; unit_price: number; total_price: number }>;
    }) => {
      const t = requireToken();
      const { data, error } = await rpc('create_order', {
        session_token: t,
        input_data: orderData as unknown as never,
      });
      if (error) throw new Error(error.message);
      return (Array.isArray(data) ? data[0] : data) as Order;
    },
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: ['crm', 'orders'] });
      qc.invalidateQueries({ queryKey: ['crm', 'customers'] });
      toast({ title: 'Success', description: `Order ${order?.order_number ?? ''} created successfully` });
    },
    onError: () =>
      toast({ title: 'Error', description: 'Failed to create order', variant: 'destructive' }),
  });

  const updateOrder = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Order> }) => {
      const t = requireToken();
      const { data, error } = await rpc('update_order', {
        session_token: t,
        order_id: id,
        input_data: updates as unknown as never,
      });
      if (error) throw new Error(error.message);
      return (Array.isArray(data) ? data[0] : data) as Order;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['crm', 'orders'] });
      toast({ title: 'Success', description: 'Order updated successfully' });
    },
    onError: () =>
      toast({ title: 'Error', description: 'Failed to update order', variant: 'destructive' }),
  });

  const createTicket = useMutation({
    mutationFn: async (
      input: Omit<SupportTicket, 'id' | 'ticket_number' | 'created_at' | 'updated_at'>,
    ) => {
      const t = requireToken();
      const { data, error } = await rpc('create_support_ticket', {
        session_token: t,
        input_data: input as unknown as never,
      });
      if (error) throw new Error(error.message);
      return (Array.isArray(data) ? data[0] : data) as SupportTicket;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['crm', 'tickets'] });
      toast({ title: 'Success', description: 'Support ticket created successfully' });
    },
    onError: () =>
      toast({ title: 'Error', description: 'Failed to create support ticket', variant: 'destructive' }),
  });

  const updateTicket = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<SupportTicket> }) => {
      const t = requireToken();
      const { data, error } = await rpc('update_support_ticket', {
        session_token: t,
        ticket_id: id,
        input_data: updates as unknown as never,
      });
      if (error) throw new Error(error.message);
      return (Array.isArray(data) ? data[0] : data) as SupportTicket;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['crm', 'tickets'] });
      toast({ title: 'Success', description: 'Ticket updated successfully' });
    },
    onError: () =>
      toast({ title: 'Error', description: 'Failed to update ticket', variant: 'destructive' }),
  });

  const createInteraction = useMutation({
    mutationFn: async (input: Omit<CustomerInteraction, 'id' | 'created_at'>) => {
      const t = requireToken();
      const { data, error } = await rpc('create_customer_interaction', {
        session_token: t,
        input_data: input as unknown as never,
      });
      if (error) throw new Error(error.message);
      return (Array.isArray(data) ? data[0] : data) as CustomerInteraction;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['crm', 'interactions'] });
      toast({ title: 'Success', description: 'Interaction logged successfully' });
    },
    onError: () =>
      toast({ title: 'Error', description: 'Failed to log interaction', variant: 'destructive' }),
  });

  const updateInteraction = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<CustomerInteraction> }) => {
      const t = requireToken();
      const { data, error } = await rpc('update_customer_interaction', {
        session_token: t,
        interaction_id: id,
        input_data: updates as unknown as never,
      });
      if (error) throw new Error(error.message);
      return (Array.isArray(data) ? data[0] : data) as CustomerInteraction;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['crm', 'interactions'] });
      toast({ title: 'Success', description: 'Interaction updated successfully' });
    },
    onError: () =>
      toast({ title: 'Error', description: 'Failed to update interaction', variant: 'destructive' }),
  });

  // Preserve original imperative-style API: thin async wrappers around mutations
  return {
    customers: customersQuery.data ?? [],
    tickets: ticketsQuery.data ?? [],
    interactions: interactionsQuery.data ?? [],
    orders: ordersQuery.data ?? [],
    loading:
      customersQuery.isLoading ||
      ticketsQuery.isLoading ||
      interactionsQuery.isLoading ||
      ordersQuery.isLoading,
    createCustomer: async (input: Omit<Customer, 'id' | 'created_at' | 'updated_at'>) => {
      await createCustomer.mutateAsync(input);
    },
    updateCustomer: (id: string, updates: Partial<Customer>) =>
      updateCustomer.mutateAsync({ id, updates }),
    createTicket: async (
      input: Omit<SupportTicket, 'id' | 'ticket_number' | 'created_at' | 'updated_at'>,
    ) => {
      await createTicket.mutateAsync(input);
    },
    updateTicket: (id: string, updates: Partial<SupportTicket>) =>
      updateTicket.mutateAsync({ id, updates }),
    createInteraction: async (input: Omit<CustomerInteraction, 'id' | 'created_at'>) => {
      await createInteraction.mutateAsync(input);
    },
    updateInteraction: (id: string, updates: Partial<CustomerInteraction>) =>
      updateInteraction.mutateAsync({ id, updates }),
    createOrder: (input: Parameters<typeof createOrder.mutateAsync>[0]) =>
      createOrder.mutateAsync(input),
    updateOrder: (id: string, updates: Partial<Order>) => updateOrder.mutateAsync({ id, updates }),
    refreshData: () => {
      qc.invalidateQueries({ queryKey: ['crm'] });
    },
  };
};
