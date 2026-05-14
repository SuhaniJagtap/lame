import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Edit, Truck, Save, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';
import { vehicleSchema } from '@/lib/validation/schemas';

interface Vehicle {
  id: string;
  vehicle_id: string;
  make: string | null;
  model: string | null;
  year: number | null;
  license_plate: string | null;
  vin: string | null;
  fuel_type: string | null;
  capacity_kg: number | null;
  status: string;
  current_location: string | null;
  driver_id: string | null;
}

interface Driver {
  id: string;
  first_name: string;
  last_name: string;
}

interface EditVehicleModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle | null;
  drivers: Driver[];
  onVehicleUpdated: () => void;
}

export const EditVehicleModal: React.FC<EditVehicleModalProps> = ({
  isOpen,
  onClose,
  vehicle,
  drivers,
  onVehicleUpdated
}) => {
  const { customAuth } = useAuth();
  const customSession = customAuth.customSession;
  const [isLoading, setIsLoading] = useState(false);
  
  // Form state
  const [vehicleId, setVehicleId] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [vin, setVin] = useState('');
  const [fuelType, setFuelType] = useState('');
  const [capacityKg, setCapacityKg] = useState('');
  const [status, setStatus] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [driverId, setDriverId] = useState('');

  // Reset form when vehicle changes
  useEffect(() => {
    if (vehicle && isOpen) {
      setVehicleId(vehicle.vehicle_id || '');
      setMake(vehicle.make || '');
      setModel(vehicle.model || '');
      setYear(vehicle.year?.toString() || '');
      setLicensePlate(vehicle.license_plate || '');
      setVin(vehicle.vin || '');
      setFuelType(vehicle.fuel_type || '');
      setCapacityKg(vehicle.capacity_kg?.toString() || '');
      setStatus(vehicle.status || '');
      setCurrentLocation(vehicle.current_location || '');
      setDriverId(vehicle.driver_id || 'none');
    }
  }, [vehicle, isOpen]);

  const handleSave = async () => {
    if (!vehicle || !customSession?.sessionToken) {
      toast.error('Missing required data');
      return;
    }

    const parsed = vehicleSchema.safeParse({
      vehicleId,
      make,
      model,
      year,
      licensePlate,
      vin,
      fuelType,
      capacityKg,
      status,
      currentLocation,
      driverId,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Invalid input');
      return;
    }

    setIsLoading(true);

    try {
      const updates = {
        vehicle_id: vehicleId.trim(),
        make: make.trim() || null,
        model: model.trim() || null,
        year: year ? parseInt(year) : null,
        license_plate: licensePlate.trim() || null,
        vin: vin.trim() || null,
        fuel_type: fuelType || null,
        capacity_kg: capacityKg ? parseInt(capacityKg) : null,
        status: status || 'available',
        current_location: currentLocation.trim() || null,
        driver_id: (driverId && driverId !== "none") ? driverId : null
      };

      const { error } = await rpc('update_vehicle', {
        session_token: customSession.sessionToken,
        p_vehicle_id: vehicle.id,
        updates: updates
      });

      if (error) {
        console.error('Error updating vehicle:', error);
        toast.error(`Failed to update vehicle: ${error.message}`);
        return;
      }

      toast.success('Vehicle updated successfully');
      onVehicleUpdated();
      onClose();
    } catch (error) {
      console.error('Error updating vehicle:', error);
      toast.error('Failed to update vehicle');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  if (!vehicle) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Edit className="w-5 h-5 text-blue-600" />
            Edit Vehicle - {vehicle.vehicle_id}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Truck className="w-5 h-5 text-blue-600" />
              Basic Information
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="vehicleId" className="text-sm font-medium">
                  Vehicle ID <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="vehicleId"
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                  placeholder="e.g., MH-01-AB-1234"
                  disabled={isLoading}
                  className="focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="licensePlate" className="text-sm font-medium">License Plate</Label>
                <Input
                  id="licensePlate"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  placeholder="e.g., MH01AB1234"
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="make" className="text-sm font-medium">Make</Label>
                <Input
                  id="make"
                  value={make}
                  onChange={(e) => setMake(e.target.value)}
                  placeholder="e.g., Tata, Ashok Leyland"
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="model" className="text-sm font-medium">Model</Label>
                <Input
                  id="model"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g., Prima, Captain"
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="year" className="text-sm font-medium">Year</Label>
                <Input
                  id="year"
                  type="number"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  placeholder="e.g., 2020"
                  min="1900"
                  max="2030"
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="vin" className="text-sm font-medium">VIN</Label>
                <Input
                  id="vin"
                  value={vin}
                  onChange={(e) => setVin(e.target.value)}
                  placeholder="Vehicle Identification Number"
                  disabled={isLoading}
                />
              </div>
            </div>
          </div>

          {/* Specifications */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Specifications</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fuelType" className="text-sm font-medium">Fuel Type</Label>
                <Select value={fuelType} onValueChange={setFuelType} disabled={isLoading}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select fuel type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="diesel">Diesel</SelectItem>
                    <SelectItem value="petrol">Petrol</SelectItem>
                    <SelectItem value="cng">CNG</SelectItem>
                    <SelectItem value="electric">Electric</SelectItem>
                    <SelectItem value="hybrid">Hybrid</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="capacityKg" className="text-sm font-medium">Capacity (KG)</Label>
                <Input
                  id="capacityKg"
                  type="number"
                  value={capacityKg}
                  onChange={(e) => setCapacityKg(e.target.value)}
                  placeholder="e.g., 5000"
                  min="0"
                  disabled={isLoading}
                />
              </div>
            </div>
          </div>

          {/* Status & Location */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Status & Assignment</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="status" className="text-sm font-medium">Status</Label>
                <Select value={status} onValueChange={setStatus} disabled={isLoading}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="in_transit">In Transit</SelectItem>
                    <SelectItem value="loading">Loading</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="out_of_service">Out of Service</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="driverId" className="text-sm font-medium">Assigned Driver</Label>
                <Select value={driverId || "none"} onValueChange={(value) => setDriverId(value === "none" ? "" : value)} disabled={isLoading}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select driver" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No driver assigned</SelectItem>
                    {drivers.map((driver) => (
                      <SelectItem key={driver.id} value={driver.id}>
                        {driver.first_name} {driver.last_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="currentLocation" className="text-sm font-medium">Current Location</Label>
              <Textarea
                id="currentLocation"
                value={currentLocation}
                onChange={(e) => setCurrentLocation(e.target.value)}
                placeholder="Enter current location or address"
                disabled={isLoading}
                rows={3}
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
              className="min-w-[100px]"
            >
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !vehicleId.trim()}
              className="min-w-[100px] bg-blue-600 hover:bg-blue-700"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};