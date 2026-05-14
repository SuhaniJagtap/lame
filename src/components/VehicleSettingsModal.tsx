
import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Settings, Truck, Bell, Shield } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';

interface Vehicle {
  id: string;
  dbId: string;
  driver: string;
  status: string;
  fuel: string;
}

interface VehicleSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle;
  onVehicleUpdated?: () => void;
}

export const VehicleSettingsModal: React.FC<VehicleSettingsModalProps> = ({
  isOpen,
  onClose,
  vehicle,
  onVehicleUpdated
}) => {
  const { customAuth } = useAuth();
  const customSession = customAuth.customSession;
  const [driverName, setDriverName] = useState(vehicle.driver);
  const [fuelAlertLevel, setFuelAlertLevel] = useState('20');
  const [speedLimit, setSpeedLimit] = useState('80');
  const [gpsTracking, setGpsTracking] = useState(true);
  const [autoAlerts, setAutoAlerts] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(vehicle.status === 'maintenance');
  const [isLoading, setIsLoading] = useState(false);

  // Sync local state when vehicle or modal changes
  useEffect(() => {
    setDriverName(vehicle.driver);
    setMaintenanceMode(vehicle.status === 'maintenance');
  }, [vehicle.driver, vehicle.status, isOpen]);

  const handleSave = async () => {
    if (!customSession?.sessionToken) {
      toast.error('Authentication required');
      return;
    }

    setIsLoading(true);
    
    try {
      // Only update the maintenance status if it has changed
      const newStatus = maintenanceMode ? 'maintenance' : 'available';
      
      if (newStatus !== vehicle.status) {
        const { error } = await rpc('update_vehicle', {
          session_token: customSession.sessionToken,
          p_vehicle_id: vehicle.dbId,
          updates: {
            status: newStatus
          }
        });

        if (error) {
          console.error('Error updating vehicle status:', error);
          toast.error(`Failed to update vehicle: ${error.message}`);
          return;
        }

        toast.success(`Vehicle ${maintenanceMode ? 'enabled' : 'disabled'} maintenance mode`);
        
        // Refresh the vehicle data if callback is provided
        if (onVehicleUpdated) {
          onVehicleUpdated();
        }
      }

      onClose();
    } catch (error) {
      console.error('Unexpected error:', error);
      toast.error('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Settings className="w-5 h-5" />
            <span>Vehicle Settings - {vehicle.id}</span>
          </DialogTitle>
          <DialogDescription>
            Manage core settings and view the current driver assignment.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="general" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="general" className="flex items-center space-x-2">
              <Truck className="w-4 h-4" />
              <span>General</span>
            </TabsTrigger>
            <TabsTrigger value="alerts" className="flex items-center space-x-2">
              <Bell className="w-4 h-4" />
              <span>Alerts</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center space-x-2">
              <Shield className="w-4 h-4" />
              <span>Security</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Vehicle Information</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><strong>Vehicle ID:</strong> {vehicle.id}</div>
                <div><strong>Current Status:</strong> {vehicle.status}</div>
                <div><strong>Fuel Level:</strong> {vehicle.fuel}</div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="driverName">Assigned Driver</Label>
                <Input
                  id="driverName"
                  value={driverName}
                  readOnly
                  disabled
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="speedLimit">Speed Limit (km/h)</Label>
                <Select value={speedLimit} onValueChange={setSpeedLimit}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="60">60 km/h</SelectItem>
                    <SelectItem value="70">70 km/h</SelectItem>
                    <SelectItem value="80">80 km/h</SelectItem>
                    <SelectItem value="90">90 km/h</SelectItem>
                    <SelectItem value="100">100 km/h</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="maintenanceMode">Maintenance Mode</Label>
                  <p className="text-sm text-gray-600">Put vehicle in maintenance mode</p>
                </div>
                <Switch
                  id="maintenanceMode"
                  checked={maintenanceMode}
                  onCheckedChange={setMaintenanceMode}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="alerts" className="space-y-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fuelAlert">Low Fuel Alert Level (%)</Label>
                <Select value={fuelAlertLevel} onValueChange={setFuelAlertLevel}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10%</SelectItem>
                    <SelectItem value="15">15%</SelectItem>
                    <SelectItem value="20">20%</SelectItem>
                    <SelectItem value="25">25%</SelectItem>
                    <SelectItem value="30">30%</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="autoAlerts">Automatic Alerts</Label>
                  <p className="text-sm text-gray-600">Enable automatic system alerts</p>
                </div>
                <Switch
                  id="autoAlerts"
                  checked={autoAlerts}
                  onCheckedChange={setAutoAlerts}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="security" className="space-y-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="gpsTracking">GPS Tracking</Label>
                  <p className="text-sm text-gray-600">Enable real-time GPS tracking</p>
                </div>
                <Switch
                  id="gpsTracking"
                  checked={gpsTracking}
                  onCheckedChange={setGpsTracking}
                />
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h4 className="font-medium text-yellow-800 mb-2">Security Settings</h4>
                <p className="text-sm text-yellow-700">
                  Additional security features such as geofencing and theft protection 
                  can be configured through the advanced security panel.
                </p>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex space-x-3 pt-4 border-t">
          <Button variant="outline" onClick={onClose} className="flex-1" disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleSave} className="flex-1" disabled={isLoading}>
            {isLoading ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
