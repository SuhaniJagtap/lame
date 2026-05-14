import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Customer } from '@/hooks/useCRM';
import { useToast } from '@/hooks/use-toast';
import { Phone, Mail, MessageSquare, Calendar } from 'lucide-react';

interface ContactModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: Customer | null;
  initialMethod?: 'email' | 'phone' | 'sms' | 'meeting';
  onCreateInteraction?: (interactionData: any) => Promise<void>;
}

export const ContactModal: React.FC<ContactModalProps> = ({
  open,
  onOpenChange,
  customer,
  initialMethod,
  onCreateInteraction
}) => {
  const { toast } = useToast();
  const [contactMethod, setContactMethod] = useState<'email' | 'phone' | 'sms' | 'meeting'>('email');
  const [formData, setFormData] = useState({
    subject: '',
    message: '',
    scheduledTime: '',
    phone: '',
    priority: 'Medium'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open && initialMethod) {
      setContactMethod(initialMethod);
    }
  }, [initialMethod, open]);

  if (!customer) return null;

  const handleContactMethodChange = (value: string) => {
    setContactMethod(value as 'email' | 'phone' | 'sms' | 'meeting');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.subject || !formData.message) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Create interaction record if callback is provided
      if (onCreateInteraction) {
        const interactionData = {
          customer_id: customer.id,
          customer_name: customer.name,
          interaction_type: contactMethod === 'phone' ? 'Call' : 
                          contactMethod === 'meeting' ? 'Meeting' : 
                          contactMethod === 'email' ? 'Email' : 'SMS',
          subject: formData.subject,
          notes: `${formData.message}${formData.scheduledTime ? `\n\nScheduled for: ${new Date(formData.scheduledTime).toLocaleString()}` : ''}`,
          duration_minutes: contactMethod === 'phone' || contactMethod === 'meeting' ? 30 : undefined,
          assignee: 'Current User' // You might want to get this from auth context
        };

        await onCreateInteraction(interactionData);
      }
      
      let successMessage = '';
      switch (contactMethod) {
        case 'email':
          successMessage = `Email sent successfully to ${customer.email}`;
          break;
        case 'phone':
          successMessage = `Call scheduled with ${customer.name}`;
          break;
        case 'sms':
          successMessage = `SMS sent successfully to ${customer.phone}`;
          break;
        case 'meeting':
          successMessage = `Meeting scheduled with ${customer.name}`;
          break;
      }
      
      toast({
        title: "Success",
        description: successMessage,
      });
      
      // Reset form
      setFormData({
        subject: '',
        message: '',
        scheduledTime: '',
        phone: '',
        priority: 'Medium'
      });
      
      onOpenChange(false);
    } catch (error) {
      console.error('Error creating interaction:', error);
      toast({
        title: "Error",
        description: "Failed to process communication",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getContactIcon = () => {
    switch (contactMethod) {
      case 'email': return <Mail className="w-5 h-5" />;
      case 'phone': return <Phone className="w-5 h-5" />;
      case 'sms': return <MessageSquare className="w-5 h-5" />;
      case 'meeting': return <Calendar className="w-5 h-5" />;
      default: return <Mail className="w-5 h-5" />;
    }
  };

  const getContactTitle = () => {
    switch (contactMethod) {
      case 'email': return 'Send Email';
      case 'phone': return 'Schedule Call';
      case 'sms': return 'Send SMS';
      case 'meeting': return 'Schedule Meeting';
      default: return 'Contact Customer';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            {getContactIcon()}
            <span>{getContactTitle()} - {customer.name}</span>
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Contact Method Selection */}
          <div>
            <Label htmlFor="contactMethod">Contact Method</Label>
            <Select value={contactMethod} onValueChange={handleContactMethodChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="email">
                  <div className="flex items-center space-x-2">
                    <Mail className="w-4 h-4" />
                    <span>Email ({customer.email || 'Not available'})</span>
                  </div>
                </SelectItem>
                <SelectItem value="phone">
                  <div className="flex items-center space-x-2">
                    <Phone className="w-4 h-4" />
                    <span>Phone Call ({customer.phone || 'Not available'})</span>
                  </div>
                </SelectItem>
                <SelectItem value="sms">
                  <div className="flex items-center space-x-2">
                    <MessageSquare className="w-4 h-4" />
                    <span>SMS ({customer.phone || 'Not available'})</span>
                  </div>
                </SelectItem>
                <SelectItem value="meeting">
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4" />
                    <span>Schedule Meeting</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Customer Info Display */}
          <div className="p-3 bg-gray-50 rounded-lg">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Contact Person:</span> {customer.contact_person}
              </div>
              <div>
                <span className="font-medium">Company:</span> {customer.name}
              </div>
              <div>
                <span className="font-medium">Email:</span> {customer.email || 'Not available'}
              </div>
              <div>
                <span className="font-medium">Phone:</span> {customer.phone || 'Not available'}
              </div>
            </div>
          </div>

          {/* Subject */}
          <div>
            <Label htmlFor="subject">Subject *</Label>
            <Input
              id="subject"
              value={formData.subject}
              onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
              placeholder="Enter subject"
              required
            />
          </div>

          {/* Scheduled Time (for calls and meetings) */}
          {(contactMethod === 'phone' || contactMethod === 'meeting') && (
            <div>
              <Label htmlFor="scheduledTime">
                {contactMethod === 'phone' ? 'Call Time' : 'Meeting Time'}
              </Label>
              <Input
                id="scheduledTime"
                type="datetime-local"
                value={formData.scheduledTime}
                onChange={(e) => setFormData(prev => ({ ...prev, scheduledTime: e.target.value }))}
              />
            </div>
          )}

          {/* Priority */}
          <div>
            <Label htmlFor="priority">Priority</Label>
            <Select value={formData.priority} onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Low">Low</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="High">High</SelectItem>
                <SelectItem value="Urgent">Urgent</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Message */}
          <div>
            <Label htmlFor="message">
              {contactMethod === 'email' ? 'Email Message' : 
               contactMethod === 'sms' ? 'SMS Message' : 
               'Notes'} *
            </Label>
            <Textarea
              id="message"
              value={formData.message}
              onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
              placeholder={
                contactMethod === 'email' ? 'Enter your email message...' :
                contactMethod === 'sms' ? 'Enter your SMS message (160 chars max)...' :
                'Enter notes or agenda...'
              }
              rows={4}
              maxLength={contactMethod === 'sms' ? 160 : undefined}
              required
            />
            {contactMethod === 'sms' && (
              <div className="text-sm text-gray-500 mt-1">
                {formData.message.length}/160 characters
              </div>
            )}
          </div>
          
          <div className="flex space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? 'Processing...' : 
               contactMethod === 'phone' || contactMethod === 'meeting' ? 'Schedule' : 'Send'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
