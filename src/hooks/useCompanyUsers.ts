import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import type { Json } from '@/integrations/supabase/types';

export interface CompanyUser {
  id: string;
  user_id?: string;
  email: string;
  name: string;
  phone?: string;
  role: 'owner' | 'manager' | 'fleet_manager' | 'compliance_officer' | 'technician' | 'driver' | 'super_admin';
  location_id?: string;
  permissions: Record<string, boolean>;
  is_active: boolean;
  credential_user_id?: string;
  created_at: string;
  updated_at: string;
  source: 'profile' | 'credential';
}

export interface CreateCompanyUserData {
  user_id: string;
  email: string;
  password: string;
  name: string;
  phone?: string;
  role: 'owner' | 'manager' | 'fleet_manager' | 'compliance_officer' | 'technician' | 'driver' | 'super_admin';
  location_id?: string;
  permissions?: Record<string, boolean>;
}

const mergeCompanyUsers = (raw: any[]): CompanyUser[] => {
  const transformed = raw.map((user) => ({
    ...user,
    permissions: (user.permissions as Json)
      ? (typeof user.permissions === 'object' && user.permissions !== null
          ? (user.permissions as Record<string, boolean>)
          : {})
      : {},
    source: user.source as 'profile' | 'credential',
  })) as CompanyUser[];

  const mergedMap = new Map<string, CompanyUser>();
  for (const u of transformed) {
    const key = (u.credential_user_id || u.email).toLowerCase();
    const existing = mergedMap.get(key);
    if (!existing) {
      mergedMap.set(key, u);
      continue;
    }
    const base = existing.source === 'profile' ? existing : (u.source === 'profile' ? u : existing);
    const other = base === existing ? u : existing;
    mergedMap.set(key, {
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
    });
  }
  return Array.from(mergedMap.values());
};

export const useCompanyUsers = () => {
  const qc = useQueryClient();
  const { customAuth } = useAuth();
  const token = customAuth?.customSession?.sessionToken;
  const [companyUsers, setCompanyUsers] = useState<CompanyUser[]>([]);

  const fetchCompanyUsers = async (companyId: string) => {
    try {
      const data = await qc.fetchQuery({
        queryKey: ['company-users', token, companyId],
        queryFn: async () => {
          const { data, error } = await supabase.rpc('get_users_by_company', {
            input_company_id: companyId,
          });
          if (error) throw error;
          return mergeCompanyUsers(data || []);
        },
      });
      setCompanyUsers(data);
    } catch (error) {
      console.error('Error in fetchCompanyUsers:', error);
      toast.error('Failed to fetch company users');
    }
  };

  const invalidate = (companyId?: string) =>
    qc.invalidateQueries({ queryKey: ['company-users', token, ...(companyId ? [companyId] : [])] });

  const createMutation = useMutation({
    mutationFn: async ({ companyId, userData }: { companyId: string; userData: CreateCompanyUserData }) => {
      const { data, error } = await supabase.rpc('create_company_user', {
        input_company_id: companyId,
        user_data: {
          user_id: userData.user_id,
          email: userData.email,
          password: userData.password,
          name: userData.name,
          phone: userData.phone || null,
          role: userData.role,
          location_id: userData.location_id || null,
          permissions: userData.permissions || {},
          is_active: true,
        },
      });
      if (error) throw error;
      return data;
    },
  });

  const createCompanyUser = async (companyId: string, userData: CreateCompanyUserData) => {
    try {
      const data = await createMutation.mutateAsync({ companyId, userData });
      toast.success(`User ${userData.name} created successfully! They can now login with User ID: ${userData.user_id}`);
      await invalidate(companyId);
      await fetchCompanyUsers(companyId);
      return { success: true, data };
    } catch (error: any) {
      const msg = error?.message || '';
      if (msg.includes('duplicate key')) {
        if (msg.includes('user_id')) toast.error('User ID already exists. Please choose a different User ID.');
        else if (msg.includes('email')) toast.error('Email already exists. Please use a different email address.');
        else toast.error('This user already exists.');
      } else {
        toast.error(`Failed to create user: ${msg}`);
      }
      return { success: false, error };
    }
  };

  const updateMutation = useMutation({
    mutationFn: async ({
      companyId,
      userIdentifier,
      updates,
    }: {
      companyId: string;
      userIdentifier: string;
      updates: Partial<CompanyUser> & { user_id?: string; password?: string };
    }) => {
      if (!token) throw new Error('No session');
      const hasCredentialChanges = updates.user_id || updates.password;

      if (hasCredentialChanges) {
        const credentialUpdates: any = {
          name: updates.name,
          email: updates.email,
          phone: updates.phone,
          role: updates.role,
          is_active: updates.is_active,
        };
        if (updates.user_id) credentialUpdates.user_id = updates.user_id;
        if (updates.password) credentialUpdates.password = updates.password;

        const { data, error } = await supabase.rpc('update_user_credential', {
          session_token: token,
          old_user_id: userIdentifier,
          input_data: credentialUpdates,
        });
        if (error) throw error;
        return { kind: 'credential' as const, data };
      }

      const { data, error } = await supabase.rpc('update_company_user', {
        input_company_id: companyId,
        user_identifier: userIdentifier,
        updates,
      });
      if (error) throw error;
      return { kind: 'regular' as const, data };
    },
  });

  const updateCompanyUser = async (
    companyId: string,
    userIdentifier: string,
    updates: Partial<CompanyUser> & { user_id?: string; password?: string }
  ) => {
    try {
      const result = await updateMutation.mutateAsync({ companyId, userIdentifier, updates });
      if (result.kind === 'credential') {
        if (updates.user_id && updates.user_id !== userIdentifier) {
          toast.success(`User updated! New User ID: ${updates.user_id}. Sessions invalidated.`);
        } else if (updates.password) {
          toast.success('User updated! Password changed. Sessions invalidated.');
        } else {
          toast.success('User updated successfully');
        }
      } else if (result.data) {
        toast.success('User updated successfully');
      } else {
        toast.error('User not found or no changes made');
        return { success: false, error: 'User not found' };
      }
      await invalidate(companyId);
      await fetchCompanyUsers(companyId);
      return { success: true };
    } catch (error: any) {
      const msg = error?.message || '';
      if (msg.includes('User ID already exists')) {
        toast.error('User ID already exists. Please choose a different User ID.');
      } else {
        toast.error(`Failed to update user: ${msg}`);
      }
      return { success: false, error };
    }
  };

  const deactivateMutation = useMutation({
    mutationFn: async ({ companyId, userIdentifier }: { companyId: string; userIdentifier: string }) => {
      const { data, error } = await supabase.rpc('deactivate_company_user', {
        input_company_id: companyId,
        user_identifier: userIdentifier,
      });
      if (error) throw error;
      return data;
    },
  });

  const deactivateCompanyUser = async (companyId: string, userIdentifier: string) => {
    try {
      const data = await deactivateMutation.mutateAsync({ companyId, userIdentifier });
      if (!data) {
        toast.error('User not found');
        return { success: false, error: 'User not found' };
      }
      toast.success('User deactivated successfully');
      await invalidate(companyId);
      await fetchCompanyUsers(companyId);
      return { success: true };
    } catch (error) {
      console.error('Error in deactivateCompanyUser:', error);
      toast.error('Failed to deactivate user. Please try again.');
      return { success: false, error };
    }
  };

  const assignMutation = useMutation({
    mutationFn: async ({ companyId, userIdentifier }: { companyId: string; userIdentifier: string }) => {
      if (!token) throw new Error('No session token');
      const { data, error } = await supabase.rpc('assign_user_to_company', {
        session_token: token,
        user_identifier: userIdentifier,
        target_company_id: companyId,
      });
      if (error) throw error;
      return data;
    },
  });

  const assignUserToCompany = async (companyId: string, userIdentifier: string) => {
    try {
      await assignMutation.mutateAsync({ companyId, userIdentifier });
      toast.success('User assigned to company successfully');
      await invalidate(companyId);
      await fetchCompanyUsers(companyId);
      return { success: true };
    } catch (error: any) {
      toast.error(`Failed to assign user: ${error?.message || 'unknown error'}`);
      return { success: false, error };
    }
  };

  const loading =
    createMutation.isPending ||
    updateMutation.isPending ||
    deactivateMutation.isPending ||
    assignMutation.isPending;

  return {
    companyUsers,
    loading,
    fetchCompanyUsers,
    createCompanyUser,
    updateCompanyUser,
    deactivateCompanyUser,
    assignUserToCompany,
  };
};
