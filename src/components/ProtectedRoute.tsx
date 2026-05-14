
import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { supabase } from '@/integrations/supabase/client';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { user, loading, customAuth } = useAuth();
  const [validating, setValidating] = useState(true);
  const [serverValidated, setServerValidated] = useState(false);

  useEffect(() => {
    const validateSessionServerSide = async () => {
      // If Supabase auth is active, skip custom validation
      if (user) {
        setServerValidated(true);
        setValidating(false);
        return;
      }

      // Validate custom session on server
      try {
        const raw = localStorage.getItem('custom_session');
        if (!raw) {
          setValidating(false);
          return;
        }

        const session = JSON.parse(raw);
        if (!session?.sessionToken) {
          setValidating(false);
          return;
        }

      // Server-side validation via secure RPC
      const { data, error } = await supabase.rpc('validate_session_server_side', {
        p_session_token: session.sessionToken
      });

        if (error) {
          console.error('[ProtectedRoute] Server validation error:', error);
          setServerValidated(false);
        } else if (data && data.length > 0 && data[0].is_valid) {
          console.log('[ProtectedRoute] Server validation successful:', data[0]);
          setServerValidated(true);
        } else {
          console.log('[ProtectedRoute] Server validation failed');
          setServerValidated(false);
          // Clear invalid session
          localStorage.removeItem('custom_session');
        }
      } catch (e) {
        console.error('[ProtectedRoute] Validation exception:', e);
        setServerValidated(false);
      } finally {
        setValidating(false);
      }
    };

    validateSessionServerSide();
  }, [user, customAuth.customSession]);

  if (loading || validating) {
    return <LoadingSpinner />;
  }

  // User is authenticated if:
  // - Supabase user exists, OR
  // - Custom session is server-validated
  const isAuthenticated = Boolean(user) || serverValidated;

  if (!isAuthenticated) {
    console.log('[ProtectedRoute] Not authenticated, redirecting to credential login');
    return <Navigate to="/auth/credential-login" replace />;
  }

  return <>{children}</>;
};
