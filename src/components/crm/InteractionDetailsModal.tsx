
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CustomerInteraction } from '@/hooks/useCRM';

interface InteractionDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  interaction: CustomerInteraction | null;
}

export const InteractionDetailsModal: React.FC<InteractionDetailsModalProps> = ({
  open,
  onOpenChange,
  interaction
}) => {
  if (!interaction) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Interaction Details</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h3 className="font-semibold text-gray-900">Customer</h3>
              <p className="text-gray-600">{interaction.customer_name}</p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Type</h3>
              <p className="text-gray-600">{interaction.interaction_type}</p>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Subject</h3>
            <p className="text-gray-600">{interaction.subject}</p>
          </div>

          {interaction.notes && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Notes</h3>
              <p className="text-gray-600 whitespace-pre-wrap">{interaction.notes}</p>
            </div>
          )}

          <div className="grid grid-cols-3 gap-4">
            <div>
              <h3 className="font-semibold text-gray-900">Duration</h3>
              <p className="text-gray-600">{interaction.duration_minutes ? `${interaction.duration_minutes} minutes` : 'Not specified'}</p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Assignee</h3>
              <p className="text-gray-600">{interaction.assignee || 'Unassigned'}</p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Date</h3>
              <p className="text-gray-600">{new Date(interaction.created_at).toLocaleDateString()}</p>
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <Button onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
