import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { rpc, type RpcArgs } from '@/lib/rpc';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export interface Issue {
  id: string;
  vehicle_id: string;
  driver_name: string;
  issue_type: string;
  priority: string;
  status: string;
  description: string;
  reporter_name: string;
  assigned_to?: string;
  resolution_notes?: string;
  reported_at: string;
  resolved_at?: string;
}

export const useIssues = () => {
  const { customAuth } = useAuth();
  const token = customAuth?.customSession?.sessionToken;
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['issues', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_issues', { session_token: token! });
      if (error) throw new Error(error.message);
      return (Array.isArray(data) ? data : []) as unknown as Issue[];
    },
  });

  const issues = query.data ?? [];

  // Realtime updates
  useEffect(() => {
    if (!token) return;
    const channel = supabase
      .channel('issues-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'issues' }, () => {
        qc.invalidateQueries({ queryKey: ['issues'] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [token, qc]);

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Issue> }) => {
      const updatePayload: Partial<Issue> & { updated_at: string; resolved_at?: string } = {
        ...updates,
        updated_at: new Date().toISOString(),
      };
      if (updates.status === 'resolved' || updates.status === 'closed') {
        const current = issues.find((i) => i.id === id);
        if (current && current.status !== 'resolved' && current.status !== 'closed') {
          updatePayload.resolved_at = new Date().toISOString();
        }
      }
      const { data, error } = await rpc('update_issue', {
        session_token: token!,
        issue_id: id,
        updates: updatePayload as unknown as RpcArgs<'update_issue'>['updates'],
      });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['issues'] });
      toast.success('Issue updated successfully');
    },
    onError: () => toast.error('Failed to update issue'),
  });

  const createMutation = useMutation({
    mutationFn: async (issueData: Partial<Issue> & Record<string, unknown>) => {
      if (!token) throw new Error('Authentication required');
      const { data, error } = await rpc('create_issue', {
        session_token: token,
        input_data: {
          ...issueData,
          reported_at: new Date().toISOString(),
        } as unknown as RpcArgs<'create_issue'>['input_data'],
      });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['issues'] });
      toast.success('Issue reported successfully');
    },
    onError: () => toast.error('Failed to create issue'),
  });

  return {
    issues,
    loading: query.isLoading,
    fetchIssues: () => query.refetch().then(() => undefined),
    updateIssue: async (id: string, updates: Partial<Issue>) => {
      try {
        await updateMutation.mutateAsync({ id, updates });
        return true;
      } catch {
        return false;
      }
    },
    createIssue: async (issueData: Partial<Issue> & Record<string, unknown>) => {
      try {
        await createMutation.mutateAsync(issueData);
        return true;
      } catch {
        return false;
      }
    },
    refetch: query.refetch,
  };
};
