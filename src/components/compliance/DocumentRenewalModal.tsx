
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { documentRenewalSchema } from '@/lib/validation/schemas';
import { toast } from 'sonner';

interface DocumentRenewalModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: any;
  onRenew: (documentId: string, newExpiryDate: string) => Promise<void>;
}

export const DocumentRenewalModal: React.FC<DocumentRenewalModalProps> = ({
  isOpen,
  onClose,
  document,
  onRenew
}) => {
  const [newExpiryDate, setNewExpiryDate] = useState<Date | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!document) return;
    const parsed = documentRenewalSchema.safeParse({ newExpiryDate });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Invalid date');
      return;
    }

    setIsSubmitting(true);
    try {
      const formattedDate = format(newExpiryDate, 'yyyy-MM-dd');
      await onRenew(document.id, formattedDate);
      onClose();
      setNewExpiryDate(undefined);
    } catch (error) {
      console.error('Error renewing document:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
      setNewExpiryDate(undefined);
    }
  };

  if (!document) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Renew Document</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Document Details</Label>
            <div className="p-3 bg-gray-50 rounded-lg space-y-1">
              <p className="font-medium">{document.type}</p>
              <p className="text-sm text-gray-600">{document.chemical} • {document.vehicle_id}</p>
              <p className="text-sm text-gray-500">Current expiry: {format(new Date(document.expiry_date), 'MMM dd, yyyy')}</p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-expiry-date">New Expiry Date *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !newExpiryDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {newExpiryDate ? format(newExpiryDate, "PPP") : "Select new expiry date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={newExpiryDate}
                  onSelect={setNewExpiryDate}
                  disabled={(date) => date <= new Date()}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="flex space-x-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!newExpiryDate || isSubmitting}
              className="flex-1"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Renewing...
                </>
              ) : (
                'Renew Document'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
