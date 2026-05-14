import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Shield, Clock, User } from 'lucide-react';
import { format } from 'date-fns';

interface AuditLog {
  id: string;
  action_type: string;
  entity_type: string;
  entity_id: string;
  description: string;
  created_at: string;
  user_id?: string;
}

interface AuditLogsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  auditLogs: AuditLog[];
}

export const AuditLogsModal = ({ open, onOpenChange, auditLogs }: AuditLogsModalProps) => {
  const getActionColor = (actionType: string) => {
    if (actionType.includes('CREATE')) return 'bg-emerald-600 hover:bg-emerald-600';
    if (actionType.includes('UPDATE')) return 'bg-blue-600 hover:bg-blue-600';
    if (actionType.includes('DELETE')) return 'bg-destructive hover:bg-destructive';
    if (actionType.includes('LOGIN')) return 'bg-purple-600 hover:bg-purple-600';
    return 'bg-muted hover:bg-muted';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[85vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Audit Access Logs
          </DialogTitle>
          <DialogDescription>
            Review recent system access and activity logs. Total entries: {auditLogs.length}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 -mx-6 px-6 mt-4">
          {auditLogs.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No audit logs available
            </div>
          ) : (
            <div className="space-y-3 pr-4 pb-4">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="border rounded-lg p-4 hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Badge className={`${getActionColor(log.action_type)} text-white border-0`}>
                        {log.action_type}
                      </Badge>
                      <span className="text-sm text-muted-foreground">{log.entity_type}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      {format(new Date(log.created_at), 'MMM dd, yyyy HH:mm')}
                    </div>
                  </div>
                  
                  <p className="text-sm mb-2 text-foreground">{log.description}</p>
                  
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    {log.user_id && (
                      <div className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        <span>User ID: {log.user_id.substring(0, 8)}...</span>
                      </div>
                    )}
                    {log.entity_id && (
                      <span>Entity: {log.entity_id}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
