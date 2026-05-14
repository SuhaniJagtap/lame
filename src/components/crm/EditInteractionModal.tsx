
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { CustomerInteraction } from '@/hooks/useCRM';
import { interactionSchema } from '@/lib/validation/schemas';
import { toast } from 'sonner';

interface EditInteractionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  interaction: CustomerInteraction | null;
  onSubmit: (id: string, updates: Partial<CustomerInteraction>) => Promise<CustomerInteraction>;
}

export const EditInteractionModal: React.FC<EditInteractionModalProps> = ({
  open,
  onOpenChange,
  interaction,
  onSubmit
}) => {
  const [formData, setFormData] = useState({
    interaction_type: 'Call',
    subject: '',
    notes: '',
    duration_minutes: 0,
    assignee: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (interaction) {
      setFormData({
        interaction_type: interaction.interaction_type,
        subject: interaction.subject,
        notes: interaction.notes || '',
        duration_minutes: interaction.duration_minutes || 0,
        assignee: interaction.assignee || ''
      });
    }
  }, [interaction]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interaction) return;
    const parsed = interactionSchema.safeParse({ ...formData, customer_id: interaction.customer_id ?? '' });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Invalid input');
      return;
    }
    setIsSubmitting(true);
    
    try {
      console.log('[EditInteractionModal] Submitting updates', { id: interaction.id, updates: formData });
      await onSubmit(interaction.id, formData);
      onOpenChange(false);
    } catch (error) {
      console.error('Error updating interaction:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  if (!interaction) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Interaction</DialogTitle>
          <DialogDescription>Update the interaction details and click “Update Interaction” to save.</DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="interaction_type">Type</Label>
            <Select value={formData.interaction_type} onValueChange={(value) => setFormData(prev => ({ ...prev, interaction_type: value }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Call">Call</SelectItem>
                <SelectItem value="Email">Email</SelectItem>
                <SelectItem value="Meeting">Meeting</SelectItem>
                <SelectItem value="SMS">SMS</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="subject">Subject</Label>
            <Input
              id="subject"
              value={formData.subject}
              onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
              required
            />
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              rows={4}
            />
          </div>

          <div>
            <Label htmlFor="duration">Duration (minutes)</Label>
            <Input
              id="duration"
              type="number"
              min="0"
              value={formData.duration_minutes}
              onChange={(e) => setFormData(prev => ({ ...prev, duration_minutes: parseInt(e.target.value) || 0 }))}
            />
          </div>

          <div>
            <Label htmlFor="assignee">Assignee</Label>
            <Input
              id="assignee"
              value={formData.assignee}
              onChange={(e) => setFormData(prev => ({ ...prev, assignee: e.target.value }))}
            />
          </div>
          
          <div className="flex space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={handleCancel} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? 'Updating...' : 'Update Interaction'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
