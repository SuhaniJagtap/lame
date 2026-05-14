import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';

interface DataHealthMetric {
  category: string;
  metric: string;
  value: number;
  status: string;
  recommendation: string;
}

export const useDataHealth = () => {
  const query = useQuery({
    queryKey: ['data-health'],
    enabled: false, // manual trigger via fetchHealthData (preserved API)
    queryFn: async () => {
      const { data, error } = await rpc('check_data_health');
      if (error) {
        toast.error(error.message);
        throw new Error(error.message);
      }
      return (data ?? []) as unknown as DataHealthMetric[];
    },
  });

  const healthData = query.data ?? [];

  const fetchHealthData = useCallback(async () => {
    const result = await query.refetch();
    return result.data ?? [];
  }, [query]);

  const getOverallHealth = useCallback(() => {
    if (healthData.length === 0) return 'Unknown';
    const critical = healthData.filter((m) => m.status === 'Critical').length;
    const attention = healthData.filter((m) => m.status === 'Needs Attention').length;
    const good = healthData.filter((m) => m.status === 'Good').length;
    if (critical > 0) return 'Critical';
    if (attention > 0) return 'Needs Attention';
    if (good === healthData.length) return 'Excellent';
    return 'Good';
  }, [healthData]);

  const getHealthSummary = useCallback(
    () => ({
      total: healthData.length,
      good: healthData.filter((m) => m.status === 'Good').length,
      needsAttention: healthData.filter((m) => m.status === 'Needs Attention').length,
      critical: healthData.filter((m) => m.status === 'Critical').length,
      overallHealth: getOverallHealth(),
    }),
    [healthData, getOverallHealth],
  );

  const getMetricsByCategory = useCallback(
    () =>
      healthData.reduce((acc, m) => {
        (acc[m.category] ||= []).push(m);
        return acc;
      }, {} as Record<string, DataHealthMetric[]>),
    [healthData],
  );

  return {
    healthData,
    loading: query.isFetching,
    error: query.error ? (query.error as Error).message : null,
    fetchHealthData,
    getOverallHealth,
    getHealthSummary,
    getMetricsByCategory,
  };
};
