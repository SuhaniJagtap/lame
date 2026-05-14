import { useEffect, useMemo, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export interface RecommendationHistoryItem {
  id: string;
  recommendation_id: string;
  recommendation_type: string;
  title: string;
  description?: string;
  severity: string;
  impact_type: string;
  impact_amount: number;
  impact_percentage: number;
  confidence_score: number;
  priority_score: number;
  action_items: string[];
  data_sources: string[];
  estimated_time_to_implement: string;
  generated_at: string;
  is_current: boolean;
  superseded_at?: string;
}

export const useRecommendationHistory = () => {
  const { userProfile, customAuth } = useAuth();
  const token = customAuth?.customSession?.sessionToken;
  const companyId = userProfile?.company_id;
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['recommendation-history', token, companyId],
    enabled: !!token && !!companyId,
    queryFn: async () => {
      const { data, error } = await rpc('get_recommendation_history', { session_token: token! });
      if (error) {
        toast.error('Failed to load recommendation history');
        throw new Error(error.message);
      }
      const rows = (data ?? []) as Array<Record<string, unknown>>;
      return rows.map(
        (r) =>
          ({
            ...r,
            action_items: Array.isArray(r.action_items) ? (r.action_items as string[]) : [],
            data_sources: Array.isArray(r.data_sources) ? (r.data_sources as string[]) : [],
            is_current: typeof r.is_current === 'boolean' ? r.is_current : !r.superseded_at,
          }) as RecommendationHistoryItem,
      );
    },
  });

  const history = query.data ?? [];
  const currentRecommendations = useMemo(() => history.filter((r) => r.is_current), [history]);

  useEffect(() => {
    if (!token) return;
    const channel = supabase
      .channel('recommendation_history_updates')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'recommendation_history' },
        () => {
          qc.invalidateQueries({ queryKey: ['recommendation-history'] });
        },
      )
      .subscribe();
    return () => {
      try {
        supabase.removeChannel(channel);
      } catch {
        /* noop */
      }
    };
  }, [token, qc]);

  const getHistoryGroupedByDate = useCallback(() => {
    const grouped: Record<string, RecommendationHistoryItem[]> = {};
    history.forEach((rec) => {
      const date = new Date(rec.generated_at).toLocaleDateString();
      (grouped[date] ||= []).push(rec);
    });
    return grouped;
  }, [history]);

  const getByType = useCallback(
    (type: string) => currentRecommendations.filter((r) => r.recommendation_type === type),
    [currentRecommendations],
  );

  const getBySeverity = useCallback(
    (severity: string) => currentRecommendations.filter((r) => r.severity === severity),
    [currentRecommendations],
  );

  return {
    history,
    currentRecommendations,
    loading: query.isLoading,
    getHistoryGroupedByDate,
    getByType,
    getBySeverity,
    refetch: query.refetch,
  };
};
