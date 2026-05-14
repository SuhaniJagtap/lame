import { useQuery } from '@tanstack/react-query';
import { rpc } from '@/lib/rpc';
import { useAuth } from '@/contexts/AuthContext';

interface FinancialTrend {
  month: string;
  revenue: number;
  expenses: number;
  profit: number;
  period_start: string;
  period_end: string;
}

export const useFinancialTrends = () => {
  const { customAuth } = useAuth();
  const token = customAuth?.customSession?.sessionToken;

  const query = useQuery({
    queryKey: ['financial-trends', token, 6],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_financial_trends', {
        session_token: token!,
        months_back: 6,
      });
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as FinancialTrend[];
    },
  });

  return {
    trends: query.data ?? [],
    loading: query.isLoading,
    error: query.error ? (query.error as Error).message : null,
    refetch: query.refetch,
  };
};
