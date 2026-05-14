import { useQuery } from '@tanstack/react-query';
import { rpc } from '@/lib/rpc';
import { useAuth } from '@/contexts/AuthContext';

interface GrowthMetric {
  metric: string;
  current_value: number;
  previous_value: number;
  change_percentage: number;
}

export const useGrowthMetrics = () => {
  const { customAuth } = useAuth();
  const token = customAuth?.customSession?.sessionToken;

  const query = useQuery({
    queryKey: ['growth-metrics', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_growth_metrics', { session_token: token! });
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as GrowthMetric[];
    },
  });

  return {
    metrics: query.data ?? [],
    loading: query.isLoading,
    error: query.error ? (query.error as Error).message : null,
    refetch: query.refetch,
  };
};
