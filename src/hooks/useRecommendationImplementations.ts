import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { rpc, type RpcArgs } from '@/lib/rpc';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export interface RecommendationImplementation {
  id: string;
  recommendation_id: string;
  recommendation_type: string;
  title: string;
  description?: string;
  expected_impact_amount: number;
  expected_impact_percentage: number;
  actual_impact_amount?: number;
  actual_impact_percentage?: number;
  status: 'planned' | 'in_progress' | 'completed' | 'abandoned';
  implementation_date?: string;
  completion_date?: string;
  assigned_to?: string;
  notes?: string;
  confidence_score?: number;
  priority_score?: number;
  data_sources?: unknown[];
  created_at: string;
  updated_at: string;
}

type ImplementationUpdates = {
  status?: string;
  actual_impact_amount?: number;
  actual_impact_percentage?: number;
  implementation_date?: string;
  completion_date?: string;
  notes?: string;
};

export const useRecommendationImplementations = () => {
  const { customAuth } = useAuth();
  const token = customAuth?.customSession?.sessionToken;
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['recommendation-implementations', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_recommendation_implementations', {
        session_token: token!,
      });
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as RecommendationImplementation[];
    },
  });

  const implementations = query.data ?? [];

  const getImplementationStatus = useCallback(
    (recommendation_id: string) =>
      implementations.find((impl) => impl.recommendation_id === recommendation_id),
    [implementations],
  );

  const updateMutation = useMutation({
    mutationFn: async ({ implId, updates }: { implId: string; updates: ImplementationUpdates }) => {
      if (!token) throw new Error('Authentication required');
      const { data, error } = await rpc('update_recommendation_implementation', {
        session_token: token,
        impl_id: implId,
        updates,
      });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['recommendation-implementations'] });
      toast.success('Implementation updated');
    },
    onError: () => toast.error('Failed to update implementation'),
  });

  const createMutation = useMutation({
    mutationFn: async (input: {
      recommendation_id: string;
      recommendation_type: string;
      title: string;
      description?: string;
      expected_impact_amount: number;
      expected_impact_percentage: number;
      status?: 'planned' | 'in_progress' | 'completed' | 'abandoned';
      notes?: string;
      confidence_score?: number;
      priority_score?: number;
      data_sources?: unknown[];
    }) => {
      if (!token) throw new Error('Authentication required');
      const { data, error } = await rpc('create_recommendation_implementation', {
        session_token: token,
        input_data: input as RpcArgs<'create_recommendation_implementation'>['input_data'],
      });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['recommendation-implementations'] });
      toast.success('Implementation plan created');
    },
    onError: () => toast.error('Failed to save implementation'),
  });

  const updateImplementation = (implId: string, updates: ImplementationUpdates) =>
    updateMutation.mutateAsync({ implId, updates });

  const createImplementation = async (data: Parameters<typeof createMutation.mutateAsync>[0]) => {
    const existing = getImplementationStatus(data.recommendation_id);
    if (existing) {
      const updates: RpcArgs<'update_recommendation_implementation'>['updates'] = {
        status: data.status || 'planned',
        notes: data.notes,
      };
      if (data.status === 'in_progress' && !existing.implementation_date) {
        updates.implementation_date = new Date().toISOString();
      }
      if (data.status === 'completed' && !existing.completion_date) {
        updates.completion_date = new Date().toISOString();
      }
      return updateImplementation(existing.id, updates);
    }
    return createMutation.mutateAsync(data);
  };

  const getAccuracyMetrics = useCallback(() => {
    const completed = implementations.filter(
      (i) => i.status === 'completed' && i.actual_impact_amount,
    );
    if (completed.length === 0) {
      return {
        totalImplemented: 0,
        averageAccuracy: 0,
        totalExpectedImpact: 0,
        totalActualImpact: 0,
        successRate: 0,
      };
    }
    const totalExpected = completed.reduce((s, i) => s + (i.expected_impact_amount || 0), 0);
    const totalActual = completed.reduce((s, i) => s + (i.actual_impact_amount || 0), 0);
    const accuracy = completed.map((i) => {
      const expected = i.expected_impact_amount || 0;
      const actual = i.actual_impact_amount || 0;
      return expected > 0 ? Math.abs((actual / expected) * 100) : 0;
    });
    return {
      totalImplemented: completed.length,
      averageAccuracy: accuracy.reduce((s, a) => s + a, 0) / accuracy.length,
      totalExpectedImpact: totalExpected,
      totalActualImpact: totalActual,
      successRate: totalExpected > 0 ? (totalActual / totalExpected) * 100 : 0,
    };
  }, [implementations]);

  const getByStatus = useCallback(
    (status: RecommendationImplementation['status']) =>
      implementations.filter((i) => i.status === status),
    [implementations],
  );

  return {
    implementations,
    loading: query.isLoading,
    createImplementation,
    updateImplementation,
    getAccuracyMetrics,
    getByStatus,
    getImplementationStatus,
    refetch: query.refetch,
  };
};
