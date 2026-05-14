
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, CheckCircle } from 'lucide-react';
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

interface NewIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onIssueCreated: () => void;
}

interface Vehicle {
  id: string;
  vehicle_id: string;
  driver_id: string | null;
  driver?: {
    first_name: string;
    last_name: string;
  };
}

interface Driver {
  id: string;
  first_name: string;
  last_name: string;
}

export const NewIssueModal: React.FC<NewIssueModalProps> = ({
  isOpen,
  onClose,
  onIssueCreated
}) => {
  const { userProfile, customAuth } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicleId, setVehicleId] = useState('');
  const [driverName, setDriverName] = useState('');
  const [issueType, setIssueType] = useState('');
  const [priority, setPriority] = useState('');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      fetchVehiclesAndDrivers();
    }
  }, [isOpen]);

  const fetchVehiclesAndDrivers = async () => {
    try {
      const sessionToken = customAuth.customSession?.sessionToken;
      if (!sessionToken) {
        toast.error('Authentication required');
        return;
      }

      const [vehiclesRes, driversRes] = await Promise.all([
        rpc('get_vehicles', { session_token: sessionToken }),
        rpc('get_drivers', { session_token: sessionToken }),
      ]);

      if (vehiclesRes.error) {
        console.error('Error fetching vehicles:', vehiclesRes.error);
        toast.error('Failed to load vehicles');
        return;
      }
      if (driversRes.error) {
        console.error('Error fetching drivers:', driversRes.error);
        toast.error('Failed to load drivers');
        return;
      }

      const allDrivers = (driversRes.data ?? []) as Array<{
        id: string; first_name: string; last_name: string; status: string | null;
      }>;
      const driversById = new Map(allDrivers.map(d => [d.id, d]));

      const mappedVehicles: Vehicle[] = ((vehiclesRes.data ?? []) as Array<{
        id: string; vehicle_id: string; driver_id: string | null;
      }>)
        .sort((a, b) => a.vehicle_id.localeCompare(b.vehicle_id))
        .map(v => {
          const drv = v.driver_id ? driversById.get(v.driver_id) : undefined;
          return {
            id: v.id,
            vehicle_id: v.vehicle_id,
            driver_id: v.driver_id,
            driver: drv ? { first_name: drv.first_name, last_name: drv.last_name } : undefined,
          };
        });

      const activeDrivers: Driver[] = allDrivers
        .filter(d => d.status === 'active')
        .sort((a, b) => a.first_name.localeCompare(b.first_name))
        .map(d => ({ id: d.id, first_name: d.first_name, last_name: d.last_name }));

      setVehicles(mappedVehicles);
      setDrivers(activeDrivers);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleVehicleChange = (selectedVehicleId: string) => {
    setVehicleId(selectedVehicleId);
    const vehicle = vehicles.find(v => v.id === selectedVehicleId);
    if (vehicle?.driver) {
      setDriverName(`${vehicle.driver.first_name} ${vehicle.driver.last_name}`);
    } else {
      setDriverName('');
    }
  };

  const handleDriverChange = (selectedDriverName: string) => {
    setDriverName(selectedDriverName);
    // Find vehicle assigned to this driver
    const vehicle = vehicles.find(v => 
      v.driver && `${v.driver.first_name} ${v.driver.last_name}` === selectedDriverName
    );
    if (vehicle) {
      setVehicleId(vehicle.id);
    } else {
      setVehicleId('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!vehicleId || !driverName || !issueType || !priority || !description || !reporterName) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);

    try {
      // Get the selected vehicle's vehicle_id for the database
      const selectedVehicle = vehicles.find(v => v.id === vehicleId);
      if (!selectedVehicle) {
        toast.error('Selected vehicle not found');
        return;
      }

      const sessionToken = customAuth.customSession?.sessionToken;
      if (!sessionToken) {
        toast.error('Authentication required');
        return;
      }

      const { error } = await rpc('create_issue', {
        session_token: sessionToken,
        input_data: {
          vehicle_id: selectedVehicle.vehicle_id,
          driver_name: driverName,
          issue_type: issueType,
          priority,
          description,
          reporter_name: reporterName,
          status: 'open',
          reported_at: new Date().toISOString(),
        } as Parameters<typeof rpc<'create_issue'>>[1]['input_data']
      });

      if (error) {
        console.error('Error submitting issue:', error);
        toast.error('Failed to submit issue. Please try again.');
        return;
      }

      console.log('Issue reported successfully:', {
        vehicleId: selectedVehicle.vehicle_id,
        driverName,
        issueType,
        priority,
        description,
        reporterName,
        timestamp: new Date().toISOString()
      });

      setIsSubmitted(true);
      toast.success('Issue reported successfully!');
      
      // Reset form and call onIssueCreated after 2 seconds
      setTimeout(() => {
        setIsSubmitted(false);
        setVehicleId('');
        setDriverName('');
        setIssueType('');
        setPriority('');
        setDescription('');
        setReporterName('');
        onIssueCreated();
        onClose();
      }, 2000);
    } catch (error) {
      console.error('Unexpected error:', error);
      toast.error('An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setVehicleId('');
      setDriverName('');
      setIssueType('');
      setPriority('');
      setDescription('');
      setReporterName('');
      setIsSubmitted(false);
      setLoading(true);
      onClose();
    }
  };

  if (isSubmitted) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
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
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5" />
            <span>Report New Issue</span>
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2">Loading vehicles and drivers...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="vehicleId">Vehicle *</Label>
                <Select value={vehicleId} onValueChange={handleVehicleChange} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select vehicle..." />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles.map((vehicle) => (
                      <SelectItem key={vehicle.id} value={vehicle.id}>
                        {vehicle.vehicle_id}
                        {vehicle.driver && ` - ${vehicle.driver.first_name} ${vehicle.driver.last_name}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="driverName">Driver *</Label>
                <Select value={driverName} onValueChange={handleDriverChange} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select driver..." />
                  </SelectTrigger>
                  <SelectContent>
                    {drivers.map((driver) => (
                      <SelectItem key={driver.id} value={`${driver.first_name} ${driver.last_name}`}>
                        {driver.first_name} {driver.last_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
              <Button type="button" variant="outline" onClick={handleClose} className="flex-1" disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || loading} className="flex-1">
                {isSubmitting ? 'Submitting...' : 'Submit Report'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
