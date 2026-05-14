import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { rpc } from '@/lib/rpc';
import { useAuth } from '@/contexts/AuthContext';

export interface SubscriptionData {
  subscribed: boolean;
  subscription_tier: string | null;
  subscription_end: string | null;
}

export interface BillingHistoryItem {
  id: string;
  invoice_id: string;
  amount: number;
  currency: string;
  status: string;
  billing_period_start: string;
  billing_period_end: string;
  payment_method: string | null;
  invoice_url: string | null;
  created_at: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  currency: string;
  interval: string;
  features: string[];
  is_active: boolean;
}

export const useSubscription = () => {
  const queryClient = useQueryClient();

  const checkSubscription = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('check-subscription');
      if (error) throw error;
      return data as SubscriptionData;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['subscription'], data);
    },
  });

  const createCheckout = useMutation({
    mutationFn: async (planId: string) => {
      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: { planId },
      });
      if (error) throw error;
      return data;
    },
  });

  const openCustomerPortal = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('customer-portal');
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      if (data.url) {
        window.open(data.url, '_blank');
      }
    },
  });

  return {
    checkSubscription,
    createCheckout,
    openCustomerPortal,
  };
};

export const useBillingHistory = () => {
  const { customAuth } = useAuth();
  const customSession = customAuth.customSession;
  const token = customSession?.sessionToken;
  return useQuery({
    queryKey: ['billing-history', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_billing_history', { session_token: token! });
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as BillingHistoryItem[];
    },
  });
};

export const useSubscriptionPlans = () => {
  const { customAuth } = useAuth();
  const customSession = customAuth.customSession;
  const token = customSession?.sessionToken;
  return useQuery({
    queryKey: ['subscription-plans', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_active_subscription_plans', { session_token: token! });
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as SubscriptionPlan[];
    },
  });
};

export const useCurrentSubscription = () => {
  const { customAuth } = useAuth();
  const customSession = customAuth.customSession;
  const token = customSession?.sessionToken;
  return useQuery({
    queryKey: ['current-subscription', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_current_subscription', { session_token: token! });
      if (error) throw new Error(error.message);
      const rows = (data ?? []) as unknown as Array<{
        subscribed?: boolean;
        subscription_tier?: string | null;
        subscription_end?: string | null;
        [key: string]: unknown;
      }>;
      return rows[0] ?? null;
    },
  });
};
