import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { rpc, type RpcArgs } from '@/lib/rpc';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export interface AuditLog {
  id: string;
  user_id: string | null;
  action_type: string;
  entity_type: string;
  entity_id: string | null;
  description: string;
  metadata: Record<string, unknown>;
  created_at: string;
  user_name?: string;
}

export const useAuditLogs = () => {
  const { customAuth } = useAuth();
  const token = customAuth?.customSession?.sessionToken;
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['audit-logs', token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await rpc('get_audit_logs', { session_token: token! });
      if (error) throw new Error(error.message);
      const rows = Array.isArray(data) ? data : [];
      return rows.map((log) => {
        let metadata: Record<string, unknown> = {};
        try {
          const md = (log as { metadata?: unknown }).metadata;
          if (md) {
            if (typeof md === 'string') metadata = JSON.parse(md);
            else if (typeof md === 'object') metadata = md as Record<string, unknown>;
          }
        } catch {
          metadata = {};
        }
        return {
          ...(log as AuditLog),
          metadata,
          user_name: (log as AuditLog).user_id ? 'User' : 'System',
        } as AuditLog;
      });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (logData: {
      action_type: string;
      entity_type: string;
      entity_id?: string;
      description: string;
      metadata?: Record<string, unknown>;
    }) => {
      if (!token) throw new Error('No session token available for audit logging');
      const payload = {
        action_type: logData.action_type,
        entity_type: logData.entity_type,
        entity_id: logData.entity_id || null,
        description: logData.description,
        metadata: logData.metadata || {},
      };
      const { data, error } = await rpc('create_audit_log', {
        session_token: token,
        input_data: payload as unknown as RpcArgs<'create_audit_log'>['input_data'],
      });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['audit-logs'] });
    },
    onError: (e) => {
      console.error('Error creating audit log:', e);
      toast.error('Failed to create audit log');
    },
  });

  return {
    auditLogs: query.data ?? [],
    loading: query.isLoading,
    createAuditLog: createMutation.mutateAsync,
    refetch: query.refetch,
  };
};
