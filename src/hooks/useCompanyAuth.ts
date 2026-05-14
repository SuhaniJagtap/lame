import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface CompanyInfo {
  company_id: string;
  company_name: string;
  company_email: string;
  company_status: string;
}

export const useCompanyAuth = () => {
  const [companyInfo, setCompanyInfo] = useState<CompanyInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const { customAuth } = useAuth();

  useEffect(() => {
    const fetchCompanyInfo = async () => {
      if (!customAuth.customSession?.sessionToken) {
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase.rpc('get_user_company_info', {
          session_token: customAuth.customSession.sessionToken
        });

        if (error) {
          console.error('Error fetching company info:', error);
          setCompanyInfo(null);
        } else if (data && data.length > 0) {
          setCompanyInfo(data[0]);
        } else {
          setCompanyInfo(null);
        }
      } catch (error) {
        console.error('Error in fetchCompanyInfo:', error);
        setCompanyInfo(null);
      } finally {
        setLoading(false);
      }
    };

    if (customAuth.isAuthenticated) {
      fetchCompanyInfo();
    } else {
      setLoading(false);
    }
  }, [customAuth.isAuthenticated, customAuth.customSession?.sessionToken]);

  return {
    companyInfo,
    loading,
    hasCompany: !!companyInfo,
    companyName: companyInfo?.company_name,
    isCompanyActive: companyInfo?.company_status === 'active'
  };
};