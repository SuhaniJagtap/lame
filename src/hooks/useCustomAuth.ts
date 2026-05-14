
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getErrorMessage } from '@/lib/errors';

interface CustomSession {
  sessionToken: string;
  userId: string;
  expiresAt: string;
}

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  location_id?: string;
  permissions?: Record<string, boolean>;
  is_active: boolean;
  credential_user_id?: string;
  company_id?: string;
}

const SESSION_DURATION_HOURS = 24 * 7;

const getRollingExpiryIso = () => {
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + SESSION_DURATION_HOURS);
  return expiresAt.toISOString();
};

export const useCustomAuth = () => {
  const [customSession, setCustomSession] = useState<CustomSession | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Initialize custom auth state
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const storedSession = localStorage.getItem('custom_session');
        if (storedSession) {
          const session: CustomSession = JSON.parse(storedSession);
          
          // Validate the session token
          const { data: validationResult, error } = await supabase
            .rpc('validate_session_token', { token: session.sessionToken });

          if (error || !validationResult?.[0]?.is_valid) {
            // Session is invalid/expired — clear and bounce to login so the user
            // doesn't see a half-loaded dashboard with "Failed to load X" toasts.
            localStorage.removeItem('custom_session');
            setCustomSession(null);
            setUserProfile(null);
            const path = window.location.pathname;
            if (path !== '/login' && path !== '/' && !path.startsWith('/auth')) {
              window.location.replace('/login');
            }
          } else {
            // Session is valid: refresh local rolling expiry and fetch profile
            const refreshedSession: CustomSession = {
              ...session,
              expiresAt: getRollingExpiryIso()
            };

            localStorage.setItem('custom_session', JSON.stringify(refreshedSession));
            setCustomSession(refreshedSession);
            await fetchUserProfile(refreshedSession.userId, refreshedSession.sessionToken);
          }
        }
      } catch (error) {
        console.error('Error initializing custom auth:', error);
        localStorage.removeItem('custom_session');
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const fetchUserProfile = async (userId: string, sessionToken?: string): Promise<UserProfile | null> => {
    console.log('Fetching user profile for:', userId);

    try {
      const { data, error } = await supabase.rpc('get_custom_profile', {
        p_user_identifier: userId,
        p_session_token: sessionToken || customSession?.sessionToken || ''
      });

      if (error) {
        console.error('Error fetching profile via RPC:', error);
        setUserProfile(null);
        return null;
      }

      if (!data || data.length === 0) {
        console.log('No profile found for user:', userId);
        setUserProfile(null);
        return null;
      }

      const profile = data[0];
      console.log('Found profile via RPC:', profile);
      
      const transformedProfile: UserProfile = {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        role: profile.role,
        permissions: (profile.permissions && typeof profile.permissions === 'object' && !Array.isArray(profile.permissions)) 
          ? profile.permissions as Record<string, boolean> 
          : {},
        phone: profile.phone,
        location_id: profile.location_id,
        is_active: profile.is_active,
        credential_user_id: profile.credential_user_id,
        company_id: profile.company_id
      };

      setUserProfile(transformedProfile);
      return transformedProfile;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      setUserProfile(null);
      return null;
    }
  };

  const signInWithCredentials = async (userId: string, password: string): Promise<{ success: boolean; error?: string; profile?: UserProfile | null }> => {
    try {
      const normalizedUserId = userId.trim();

      // Verify password using the existing function
      const { data: passwordResult, error: passwordError } = await supabase
        .rpc('verify_user_password', {
          input_user_id: normalizedUserId,
          input_password: password
        });

      if (passwordError) {
        throw new Error('Password verification failed');
      }

      const passwordCheck = Array.isArray(passwordResult) ? passwordResult[0] : null;
      const isPasswordValid = Boolean(passwordCheck?.is_valid);

      if (!isPasswordValid) {
        throw new Error('Invalid User ID or password');
      }

      // Create a new session with rolling 7-day local expiry
      const { data: sessionData, error: sessionError } = await supabase
        .rpc('create_user_session', { input_user_id: normalizedUserId });

      const createdSession = Array.isArray(sessionData) ? sessionData[0] : null;

      if (sessionError || !createdSession?.session_token) {
        throw new Error(sessionError?.message || 'Failed to create session');
      }

      const newSession: CustomSession = {
        sessionToken: createdSession.session_token,
        userId: normalizedUserId,
        expiresAt: getRollingExpiryIso()
      };

      // Store session in localStorage
      localStorage.setItem('custom_session', JSON.stringify(newSession));
      setCustomSession(newSession);

      // Fetch user profile with the new session token
      const profile = await fetchUserProfile(normalizedUserId, newSession.sessionToken);

      return { success: true, profile };
    } catch (error: unknown) {
      return { success: false, error: getErrorMessage(error) };
    }
  };

  const signOut = async () => {
    try {
      if (customSession) {
        // Clean up session from database
        await supabase
          .from('user_sessions')
          .delete()
          .eq('session_token', customSession.sessionToken);
      }
    } catch (error) {
      console.error('Error cleaning up session:', error);
    } finally {
      // Clear local state
      localStorage.removeItem('custom_session');
      setCustomSession(null);
      setUserProfile(null);
    }
  };

  const refreshProfile = async () => {
    if (customSession) {
      await fetchUserProfile(customSession.userId);
    }
  };

  // New: consider the user authenticated if there is a valid (non-expired) session
  const isSessionValid = (session: CustomSession | null) => {
    if (!session) return false;
    const expiresAtMs = new Date(session.expiresAt).getTime();
    return Number.isFinite(expiresAtMs) ? expiresAtMs > Date.now() : true;
  };

  return {
    customSession,
    userProfile,
    loading,
    signInWithCredentials,
    signOut,
    refreshProfile,
    isAuthenticated: isSessionValid(customSession)
  };
};
