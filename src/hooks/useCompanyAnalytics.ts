import { useQuery } from '@tanstack/react-query';
import { rpc } from '@/lib/rpc';
import { useAuth } from '@/contexts/AuthContext';

interface CompanyAnalytics {
  company_id: string;
  company_name: string;
  total_revenue: number;
  fleet_count: number;
  active_users: number;
  compliance_score: number;
}

export const useCompanyAnalytics = () => {
  const { customAuth } = useAuth();
  const token = customAuth?.customSession?.sessionToken;

  const query = useQuery({
    queryKey: ['company-analytics', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_company_analytics', { session_token: token! });
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as CompanyAnalytics[];
    },
  });

  return {
    analytics: query.data ?? [],
    loading: query.isLoading,
    error: query.error ? (query.error as Error).message : null,
    refetch: query.refetch,
  };
};
