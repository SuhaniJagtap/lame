
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SupportTicket } from '@/hooks/useCRM';

interface TicketDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticket: SupportTicket | null;
  onUpdateClick: () => void;
}

export const TicketDetailsModal: React.FC<TicketDetailsModalProps> = ({
  open,
  onOpenChange,
  ticket,
  onUpdateClick
}) => {
  if (!ticket) return null;

  const getStatusColor = (status: string) => {
    const colors = {
      open: 'bg-blue-100 text-blue-800',
      'in progress': 'bg-yellow-100 text-yellow-800',
      resolved: 'bg-green-100 text-green-800',
      closed: 'bg-gray-100 text-gray-800'
    };
    return colors[status.toLowerCase()] || 'bg-gray-100 text-gray-800';
  };

  const getPriorityColor = (priority: string) => {
    const colors = {
      low: 'bg-blue-100 text-blue-800',
      medium: 'bg-yellow-100 text-yellow-800',
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800'
    };
    return colors[priority.toLowerCase()] || 'bg-gray-100 text-gray-800';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Ticket Details</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h3 className="font-semibold text-gray-900">Ticket Number</h3>
              <p className="text-gray-600">{ticket.ticket_number}</p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Customer</h3>
              <p className="text-gray-600">{ticket.customer_name}</p>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Subject</h3>
            <p className="text-gray-600">{ticket.subject}</p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Status</h3>
              <Badge className={getStatusColor(ticket.status)}>
                {ticket.status}
              </Badge>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Priority</h3>
              <Badge className={getPriorityColor(ticket.priority)}>
                {ticket.priority}
              </Badge>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Category</h3>
              <p className="text-gray-600">{ticket.category}</p>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Assignee</h3>
            <p className="text-gray-600">{ticket.assignee || 'Unassigned'}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <h3 className="font-semibold text-gray-900">Created</h3>
              <p className="text-gray-600">{new Date(ticket.created_at).toLocaleDateString()}</p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Last Updated</h3>
              <p className="text-gray-600">{new Date(ticket.updated_at).toLocaleDateString()}</p>
            </div>
          </div>

          <div className="flex space-x-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
              Close
            </Button>
            <Button onClick={onUpdateClick} className="flex-1">
              Update Ticket
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
