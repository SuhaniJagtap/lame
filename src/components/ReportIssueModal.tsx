
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useIssues } from '@/hooks/useIssues';

interface Vehicle {
  id: string;
  driver: string;
}

interface ReportIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle;
  onIssueCreated?: () => void;
}

export const ReportIssueModal: React.FC<ReportIssueModalProps> = ({
  isOpen,
  onClose,
  vehicle,
  onIssueCreated
}) => {
  const [issueType, setIssueType] = useState('');
  const [priority, setPriority] = useState('');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { customAuth } = useAuth();
  const customSession = customAuth.customSession;
  const { createIssue } = useIssues();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!issueType || !priority || !description || !reporterName) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!customSession?.sessionToken) {
      toast.error('You must be logged in to report issues');
      return;
    }

    setIsSubmitting(true);

    try {
      const issueData = {
        vehicle_id: vehicle.id,
        driver_name: vehicle.driver,
        issue_type: issueType,
        priority: priority,
        description: description,
        reporter_name: reporterName,
        status: 'open'
      };

      console.log('Submitting issue with data:', issueData);

      const success = await createIssue(issueData);

      if (!success) {
        return; // Error handling is already done in useIssues hook
      }

      console.log('Issue reported successfully:', {
        vehicleId: vehicle.id,
        issueType,
        priority,
        description,
        reporterName,
        timestamp: new Date().toISOString()
      });

      setIsSubmitted(true);
      
      // Notify parent component that issue was created
      if (onIssueCreated) {
        onIssueCreated();
      }
      
      // Reset form after 2 seconds and close
      setTimeout(() => {
        setIsSubmitted(false);
        setIssueType('');
        setPriority('');
        setDescription('');
        setReporterName('');
        onClose();
      }, 2000);
    } catch (error) {
      console.error('Unexpected error:', error);
      toast.error('An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md">
          <div className="text-center py-6">
            <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Issue Reported Successfully!</h3>
            <p className="text-gray-600">Your issue report has been submitted and will be reviewed by the maintenance team.</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5" />
            <span>Report Issue - {vehicle.id}</span>
          </DialogTitle>
        </DialogHeader>

        {!customSession?.sessionToken ? (
          <div className="text-center py-6">
            <p className="text-gray-600 mb-4">You must be logged in to report issues.</p>
            <Button onClick={onClose}>Close</Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Vehicle Information</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><strong>Vehicle ID:</strong> {vehicle.id}</div>
                <div><strong>Driver:</strong> {vehicle.driver}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="issueType">Issue Type *</Label>
                <Select value={issueType} onValueChange={setIssueType} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select issue type..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mechanical">Mechanical Problem</SelectItem>
                    <SelectItem value="electrical">Electrical Issue</SelectItem>
                    <SelectItem value="tire">Tire Problem</SelectItem>
                    <SelectItem value="fuel">Fuel System</SelectItem>
                    <SelectItem value="safety">Safety Equipment</SelectItem>
                    <SelectItem value="cargo">Cargo Issue</SelectItem>
                    <SelectItem value="documentation">Documentation</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="priority">Priority Level *</Label>
                <Select value={priority} onValueChange={setPriority} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select priority..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="critical">Critical - Vehicle Unsafe</SelectItem>
                    <SelectItem value="high">High - Immediate Attention</SelectItem>
                    <SelectItem value="medium">Medium - Schedule Repair</SelectItem>
                    <SelectItem value="low">Low - Next Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reporterName">Reporter Name *</Label>
              <Input
                id="reporterName"
                placeholder="Enter your name"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Issue Description *</Label>
              <Textarea
                id="description"
                placeholder="Please provide a detailed description of the issue..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                required
              />
            </div>

            <div className="flex space-x-3 pt-4">
              <Button type="button" variant="outline" onClick={onClose} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} className="flex-1">
                {isSubmitting ? 'Submitting...' : 'Submit Report'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
