import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RefreshCw, LogOut, Monitor, Smartphone, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { format, formatDistanceToNow } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';

interface Session {
  id: string;
  user_id: string;
  token: string;
  created_at: string;
  expires_at: string;
  last_accessed: string;
  user_name: string | null;
  user_email: string | null;
}

interface SessionManagementModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const SessionManagementModal = ({ open, onOpenChange }: SessionManagementModalProps) => {
  const { customAuth } = useAuth();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      loadSessions();
    }
  }, [open]);

  const loadSessions = async () => {
    setLoading(true);
    try {
      if (!customAuth.customSession?.sessionToken) {
        toast.error('No active session found');
        return;
      }

      const { data, error } = await supabase.rpc('get_user_sessions', {
        p_session_token: customAuth.customSession.sessionToken
      });

      if (error) throw error;
      setSessions(data || []);
    } catch (error: any) {
      console.error('Error loading sessions:', error);
      toast.error(error.message || 'Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    try {
      if (!customAuth.customSession?.sessionToken) {
        toast.error('No active session found');
        return;
      }

      const { error } = await supabase.rpc('revoke_user_session', {
        session_token: customAuth.customSession.sessionToken,
        target_session_id: sessionId
      });

      if (error) throw error;
      
      toast.success('Session revoked successfully');
      await loadSessions();
    } catch (error: any) {
      console.error('Error revoking session:', error);
      toast.error(error.message || 'Failed to revoke session');
    }
  };

  const handleRevokeAllSessions = async () => {
    try {
      const sessionToken = customAuth.customSession?.sessionToken;
      if (!sessionToken) {
        toast.error('No active session found');
        return;
      }

      // Revoke each known session via the RPC (skips current session server-side
      // if implemented, otherwise the session list will refresh).
      const results = await Promise.allSettled(
        sessions.map((s) =>
          supabase.rpc('revoke_user_session', {
            session_token: sessionToken,
            target_session_id: s.id,
          }),
        ),
      );

      const failed = results.filter((r) => r.status === 'rejected').length;
      if (failed > 0) {
        toast.error(`Revoked with ${failed} failure(s)`);
      } else {
        toast.success('All sessions revoked successfully');
      }
      await loadSessions();
    } catch (error) {
      console.error('Error revoking sessions:', error);
      toast.error('Failed to revoke sessions');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5" />
            Session Management
          </DialogTitle>
          <DialogDescription>
            View and manage active user sessions. Total sessions: {sessions.length}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              variant="destructive"
              size="sm"
              onClick={handleRevokeAllSessions}
              disabled={sessions.length === 0}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Revoke All Sessions
            </Button>
          </div>

          <ScrollArea className="h-[400px]">
            {loading ? (
              <div className="text-center py-12 text-muted-foreground">Loading sessions...</div>
            ) : sessions.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">No active sessions</div>
            ) : (
              <div className="space-y-3 pr-4">
                {sessions.map((session) => (
                  <div
                    key={session.id}
                    className="border rounded-lg p-4 hover:bg-secondary/50 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <Monitor className="w-4 h-4 text-muted-foreground" />
                          <div>
                            <span className="font-medium">
                              {session.user_name || 'Unknown User'}
                            </span>
                            <div className="text-xs text-muted-foreground">
                              {session.user_email || session.user_id}
                            </div>
                          </div>
                          <Badge variant="outline">Active</Badge>
                        </div>

                        <div className="space-y-1 text-sm text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <Clock className="w-3 h-3" />
                            <span>
                              Last active: {formatDistanceToNow(new Date(session.last_accessed))} ago
                            </span>
                          </div>
                          <div className="text-xs">
                            Expires: {format(new Date(session.expires_at), 'MMM dd, yyyy HH:mm')}
                          </div>
                          <div className="text-xs">
                            Session ID: {session.id.substring(0, 12)}...
                          </div>
                        </div>
                      </div>

                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleRevokeSession(session.id)}
                      >
                        <LogOut className="w-4 h-4 mr-1" />
                        Revoke
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
};
