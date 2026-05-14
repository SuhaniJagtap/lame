import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calculator, IndianRupee } from 'lucide-react';
import { Vehicle } from '@/hooks/useInventory';
import { VehicleOperatingCosts } from '@/hooks/useTripProfitability';

interface VehicleCostsModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle | null;
  existingCosts?: VehicleOperatingCosts;
  onUpdateCosts: (vehicleId: string, costs: Partial<VehicleOperatingCosts>) => void;
}

export const VehicleCostsModal: React.FC<VehicleCostsModalProps> = ({
  isOpen,
  onClose,
  vehicle,
  existingCosts,
  onUpdateCosts
}) => {
  const [formData, setFormData] = useState({
    depreciation_per_km: 0,
    insurance_per_day: 0,
    maintenance_per_km: 0,
    permit_per_day: 0
  });

  useEffect(() => {
    if (existingCosts) {
      setFormData({
        depreciation_per_km: existingCosts.depreciation_per_km,
        insurance_per_day: existingCosts.insurance_per_day,
        maintenance_per_km: existingCosts.maintenance_per_km,
        permit_per_day: existingCosts.permit_per_day
      });
    } else {
      setFormData({
        depreciation_per_km: 0,
        insurance_per_day: 0,
        maintenance_per_km: 0,
        permit_per_day: 0
      });
    }
  }, [existingCosts, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (vehicle) {
      onUpdateCosts(vehicle.vehicle_id, {
        ...formData,
        is_active: true
      });
      onClose();
    }
  };

  // Calculate estimated costs for a 100km, 8-hour trip
  const sampleTripCosts = {
    distance: 100, // km
    duration: 8 // hours
  };

  const estimatedTripCost = 
    (formData.depreciation_per_km * sampleTripCosts.distance) +
    (formData.insurance_per_day * (sampleTripCosts.duration / 24)) +
    (formData.maintenance_per_km * sampleTripCosts.distance) +
    (formData.permit_per_day * (sampleTripCosts.duration / 24));

  if (!vehicle) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Calculator className="w-5 h-5 text-blue-600" />
            <span>Vehicle Operating Costs - {vehicle.vehicle_id}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm text-gray-600">Vehicle Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Vehicle ID:</span>
                  <span className="ml-2 font-medium">{vehicle.vehicle_id}</span>
                </div>
                <div>
                  <span className="text-gray-600">Make & Model:</span>
                  <span className="ml-2 font-medium">{vehicle.make} {vehicle.model}</span>
                </div>
                <div>
                  <span className="text-gray-600">License Plate:</span>
                  <span className="ml-2 font-medium">{vehicle.license_plate || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-gray-600">Status:</span>
                  <span className="ml-2 font-medium">{vehicle.status}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <form onSubmit={handleSubmit} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Operating Costs Configuration</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="depreciation">Depreciation per KM (₹)</Label>
                    <Input
                      id="depreciation"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.depreciation_per_km}
                      onChange={(e) => setFormData(prev => ({ ...prev, depreciation_per_km: Number(e.target.value) }))}
                      placeholder="e.g., 2.50"
                    />
                    <p className="text-xs text-gray-500 mt-1">Vehicle depreciation cost per kilometer</p>
                  </div>

                  <div>
                    <Label htmlFor="maintenance">Maintenance per KM (₹)</Label>
                    <Input
                      id="maintenance"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.maintenance_per_km}
                      onChange={(e) => setFormData(prev => ({ ...prev, maintenance_per_km: Number(e.target.value) }))}
                      placeholder="e.g., 1.50"
                    />
                    <p className="text-xs text-gray-500 mt-1">Average maintenance cost per kilometer</p>
                  </div>

                  <div>
                    <Label htmlFor="insurance">Insurance per Day (₹)</Label>
                    <Input
                      id="insurance"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.insurance_per_day}
                      onChange={(e) => setFormData(prev => ({ ...prev, insurance_per_day: Number(e.target.value) }))}
                      placeholder="e.g., 150.00"
                    />
                    <p className="text-xs text-gray-500 mt-1">Daily insurance cost allocation</p>
                  </div>

                  <div>
                    <Label htmlFor="permit">Permits per Day (₹)</Label>
                    <Input
                      id="permit"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.permit_per_day}
                      onChange={(e) => setFormData(prev => ({ ...prev, permit_per_day: Number(e.target.value) }))}
                      placeholder="e.g., 50.00"
                    />
                    <p className="text-xs text-gray-500 mt-1">Daily permit and license costs</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center space-x-2">
                  <IndianRupee className="w-5 h-5" />
                  <span>Cost Estimation Preview</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium mb-3">Estimated Cost for {sampleTripCosts.distance}km, {sampleTripCosts.duration}-hour Trip:</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Depreciation:</span>
                        <span>₹{(formData.depreciation_per_km * sampleTripCosts.distance).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Maintenance:</span>
                        <span>₹{(formData.maintenance_per_km * sampleTripCosts.distance).toFixed(2)}</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Insurance:</span>
                        <span>₹{(formData.insurance_per_day * (sampleTripCosts.duration / 24)).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Permits:</span>
                        <span>₹{(formData.permit_per_day * (sampleTripCosts.duration / 24)).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="border-t mt-3 pt-3">
                    <div className="flex justify-between font-bold text-lg">
                      <span>Total Indirect Costs:</span>
                      <span className="text-blue-600">₹{estimatedTripCost.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex space-x-2 justify-end">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">
                {existingCosts ? 'Update Costs' : 'Set Costs'}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
};