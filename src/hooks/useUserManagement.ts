import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/errors';
import { useAuditLogs } from './useAuditLogs';

export interface CreateUserData {
  name: string;
  email: string;
  phone?: string;
  role: 'owner' | 'manager' | 'fleet_manager' | 'compliance_officer' | 'technician' | 'driver';
  locationId?: string;
  permissions?: Record<string, boolean>;
  userId: string;
  password: string;
}

const mergeUsers = (raw: any[]) => {
  const map = new Map<string, any>();
  for (const u of raw) {
    const key = (u.credential_user_id || u.email).toLowerCase();
    const existing = map.get(key);
    if (!existing) {
      map.set(key, u);
      continue;
    }
    const base = existing.source === 'profile' ? existing : (u.source === 'profile' ? u : existing);
    const other = base === existing ? u : existing;
    map.set(key, {
      ...base,
      email: base.email || other.email,
      phone: base.phone || other.phone,
      role: base.role || other.role,
      location_id: base.location_id || other.location_id,
      permissions: { ...(other.permissions || {}), ...(base.permissions || {}) },
      credential_user_id: base.credential_user_id || other.credential_user_id,
      is_active: Boolean(existing.is_active && u.is_active),
      updated_at: base.updated_at > other.updated_at ? base.updated_at : other.updated_at,
      created_at: base.created_at < other.created_at ? base.created_at : other.created_at,
      id: base.id,
      source: base.source,
      company_id: base.company_id || other.company_id,
      company_name: base.company_name || other.company_name,
    });
  }
  return Array.from(map.values());
};

export const useUserManagement = () => {
  const qc = useQueryClient();
  const { customAuth } = useAuth();
  const token = customAuth?.customSession?.sessionToken;
  const { createAuditLog } = useAuditLogs();

  const createMutation = useMutation({
    mutationFn: async (userData: CreateUserData) => {
      if (!token) throw new Error('No valid session token');
      const inputData = {
        user_id: userData.userId,
        email: userData.email,
        password: userData.password,
        name: userData.name,
        phone: userData.phone || null,
        role: userData.role,
        location_id: userData.locationId || null,
        permissions: userData.permissions || {},
      };
      const { data, error } = await supabase.rpc('create_user_credential', {
        session_token: token,
        input_data: inputData,
      });
      if (error) throw error;
      return Array.isArray(data) ? data[0] : data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users-with-companies', token] });
      qc.invalidateQueries({ queryKey: ['user-credentials', token] });
    },
  });

  const createUser = async (userData: CreateUserData) => {
    try {
      const user = await createMutation.mutateAsync(userData);
      try {
        await createAuditLog({
          action_type: 'CREATE',
          entity_type: 'user_credentials',
          entity_id: user.id,
          description: `Created user: ${userData.name} (${userData.email}) with role: ${userData.role} and User ID: ${userData.userId}`,
          metadata: {
            user_email: userData.email,
            user_id: userData.userId,
            user_role: userData.role,
            created_by: customAuth.userProfile?.name || 'Unknown',
          },
        });
      } catch (auditError) {
        console.error('Failed to create audit log:', auditError);
      }
      toast.success(`User ${userData.name} created successfully! They can now login with User ID: ${userData.userId}`);
      return { success: true, user };
    } catch (error: any) {
      const message = getErrorMessage(error);
      const lower = message?.toLowerCase() || '';
      if (lower.includes('duplicate key')) {
        if (lower.includes('user_id')) toast.error('User ID already exists. Please choose a different User ID.');
        else if (lower.includes('email')) toast.error('Email already exists. Please use a different email address.');
        else toast.error('This user already exists.');
      } else if (lower.includes('network')) {
        toast.error('Network error. Please check your connection and try again.');
      } else {
        toast.error(`Failed to create user: ${message}`);
      }
      return { success: false, error };
    }
  };

  const fetchUsers = async () => {
    try {
      if (!token) return [];
      const data = await qc.fetchQuery({
        queryKey: ['users-with-companies', token],
        queryFn: async () => {
          const { data, error } = await supabase.rpc('get_users_with_companies', {
            session_token: token,
          });
          if (error) throw error;
          return mergeUsers(data || []);
        },
      });
      return data;
    } catch (error) {
      console.error('Error in fetchUsers:', error);
      toast.error('Failed to fetch users');
      return [];
    }
  };

  const fetchCredentials = async () => {
    try {
      if (!token) return [];
      const data = await qc.fetchQuery({
        queryKey: ['user-credentials', token],
        queryFn: async () => {
          const { data, error } = await supabase.rpc('get_user_credentials', {
            session_token: token,
          });
          if (error) throw error;
          return data || [];
        },
      });
      return data;
    } catch (error) {
      console.error('Error in fetchCredentials:', error);
      toast.error('Failed to fetch user credentials');
      return [];
    }
  };

  return {
    createUser,
    fetchUsers,
    fetchCredentials,
    loading: createMutation.isPending,
  };
};
