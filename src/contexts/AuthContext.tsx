
import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useCustomAuth } from '@/hooks/useCustomAuth';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  userProfile: any | null;
  customAuth: {
    customSession: any;
    userProfile: any;
    loading: boolean;
    isAuthenticated: boolean;
    signInWithCredentials: (userId: string, password: string) => Promise<{ success: boolean; error?: string; profile?: any }>;
    signOut: () => Promise<void>;
    refreshProfile: () => Promise<void>;
  };
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    console.warn('useAuth called outside AuthProvider, returning safe defaults');
    return {
      user: null,
      session: null,
      loading: true,
      userProfile: null,
      customAuth: {
        customSession: null,
        userProfile: null,
        loading: true,
        isAuthenticated: false,
        signInWithCredentials: async () => ({ success: false, error: 'Auth not initialized' }),
        signOut: async () => {},
        refreshProfile: async () => {},
      },
      signIn: async () => ({ error: 'Auth not initialized' }),
      signOut: async () => {},
      refreshProfile: async () => {},
    } as AuthContextType;
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [userProfile, setUserProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Initialize custom authentication
  const customAuth = useCustomAuth();

  const fetchUserProfile = async (userId: string) => {
    try {
      console.log('Fetching user profile for:', userId);
      
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        console.error('Error fetching user profile:', error);
        return;
      }

      console.log('User profile fetched successfully:', data);
      setUserProfile(data);
    } catch (error) {
      console.error('Error in fetchUserProfile:', error);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchUserProfile(user.id);
    } else if (customAuth.customSession?.userId) {
      // Ensure custom auth can refresh too
      await customAuth.refreshProfile();
    }
  };

  useEffect(() => {
    let mounted = true;
    
    const initializeAuth = async () => {
      try {
        // Check for existing Supabase session first
        const { data: { session } } = await supabase.auth.getSession();
        
        if (mounted) {
          console.log('Initial session check:', session?.user?.id);
          setSession(session);
          setUser(session?.user ?? null);
          
          if (session?.user) {
            await fetchUserProfile(session.user.id);
          }
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
      }
    };

    // Set up auth state listener for Supabase Auth
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        
        console.log('Auth state changed:', event, session?.user?.id);
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          setTimeout(() => {
            if (mounted) {
              fetchUserProfile(session.user.id);
            }
          }, 0);
        } else {
          setUserProfile(null);
        }
      }
    );

    initializeAuth();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Set loading to false when both auth systems have finished loading
  useEffect(() => {
    if (!customAuth.loading) {
      setLoading(false);
    }
  }, [customAuth.loading]);

  // Compute a unified active profile that prefers custom auth when available
  const activeUserProfile = (() => {
    const ca = customAuth.userProfile;
    if (ca) {
      return {
        ...ca,
        // Keep the original UUID user_id for database operations
        // Don't override it with credential_user_id (which is a string)
      };
    }
    return userProfile;
  })();

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    // Note: email sign-up uses redirect, sign-in does not require it.
    return { error };
  };

  const signOut = async () => {
    // Sign out from both Supabase Auth and custom auth
    await Promise.all([
      supabase.auth.signOut(),
      customAuth.signOut()
    ]);
    setUserProfile(null);
  };

  const value = {
    user,
    session,
    // Ensure consumers see loading until everything is ready
    loading: loading || customAuth.loading,
    // Expose the unified active profile
    userProfile: activeUserProfile,
    customAuth: {
      customSession: customAuth.customSession,
      userProfile: customAuth.userProfile,
      loading: customAuth.loading,
      isAuthenticated: customAuth.isAuthenticated,
      signInWithCredentials: customAuth.signInWithCredentials,
      signOut: customAuth.signOut,
      refreshProfile: customAuth.refreshProfile
    },
    signIn,
    signOut,
    refreshProfile
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
