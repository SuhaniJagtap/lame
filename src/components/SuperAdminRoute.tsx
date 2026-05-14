import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { supabase } from '@/integrations/supabase/client';

interface SuperAdminRouteProps {
  children: React.ReactNode;
}

type ServerCheck = 'pending' | 'allowed' | 'denied';

export const SuperAdminRoute: React.FC<SuperAdminRouteProps> = ({ children }) => {
  const { user, loading, customAuth } = useAuth();
  const [serverCheck, setServerCheck] = useState<ServerCheck>('pending');

  const sessionToken = customAuth.customSession?.sessionToken ?? null;

  useEffect(() => {
    let cancelled = false;

    const verify = async () => {
      // Supabase Auth users are validated via auth.uid() in RLS; trust profile here.
      if (user) {
        if (!cancelled) setServerCheck('allowed');
        return;
      }

      if (!sessionToken) {
        if (!cancelled) setServerCheck('denied');
        return;
      }

      try {
        const { data, error } = await supabase.rpc('validate_session_server_side', {
          p_session_token: sessionToken,
        });

        const row = Array.isArray(data) ? data[0] : null;
        const isValid = Boolean(row?.is_valid);
        const role = row?.user_role;

        if (cancelled) return;
        setServerCheck(isValid && role === 'super_admin' ? 'allowed' : 'denied');

        if (error) {
          console.error('Server-side super_admin check failed:', error);
        }
      } catch (err) {
        console.error('Server-side super_admin check threw:', err);
        if (!cancelled) setServerCheck('denied');
      }
    };

    if (!loading && !customAuth.loading) {
      verify();
    }

    return () => {
      cancelled = true;
    };
  }, [user, sessionToken, loading, customAuth.loading]);

  if (loading || customAuth.loading || serverCheck === 'pending') {
    return <LoadingSpinner />;
  }

  const isAuthenticated = Boolean(user) || customAuth.isAuthenticated;
  if (!isAuthenticated) {
    return <Navigate to="/auth/credential-login" replace />;
  }

  if (serverCheck !== 'allowed') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};
