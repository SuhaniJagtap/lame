import { useQuery } from '@tanstack/react-query';
import { rpc } from '@/lib/rpc';
import { useAuth } from '@/contexts/AuthContext';

interface CompanyInfo {
  company_id: string;
  company_name: string;
  company_email: string;
  company_status: string;
}

export const useCompanyInfo = () => {
  const { customAuth } = useAuth();
  const token = customAuth?.customSession?.sessionToken;
  const companyId = customAuth?.userProfile?.company_id;

  const query = useQuery({
    queryKey: ['company-info', token, companyId],
    enabled: !!token && !!customAuth?.isAuthenticated && !!companyId,
    queryFn: async () => {
      const { data, error } = await rpc('get_user_company_info', { session_token: token! });
      if (error) throw new Error(error.message);
      const rows = (data ?? []) as unknown as CompanyInfo[];
      return rows[0] ?? null;
    },
  });

  return {
    companyInfo: query.data ?? null,
    loading: query.isFetching,
    refetch: query.refetch,
  };
};
