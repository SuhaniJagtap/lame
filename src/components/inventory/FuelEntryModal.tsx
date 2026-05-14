import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Fuel, Truck, Calendar, AlertCircle } from 'lucide-react';
import { Vehicle } from '@/hooks/useInventory';
import { FuelEntry, EnhancedDispatchLog } from '@/hooks/useTripProfitability';
import { useTripProfitability } from '@/hooks/useTripProfitability';

interface FuelEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicles: Vehicle[];
  onAddFuel: (data: Omit<FuelEntry, 'id' | 'total_fuel_cost' | 'created_at' | 'updated_at'>) => void;
  dispatchId?: string;
  preSelectedVehicleId?: string;
}

export const FuelEntryModal: React.FC<FuelEntryModalProps> = ({
  isOpen,
  onClose,
  vehicles,
  onAddFuel,
  dispatchId,
  preSelectedVehicleId
}) => {
  const { enhancedDispatchLogs } = useTripProfitability();
  
  const [formData, setFormData] = useState({
    vehicle_id: preSelectedVehicleId || '',
    dispatch_id: dispatchId || '',
    fuel_quantity_liters: 0,
    fuel_price_per_liter: 0,
    fueling_date: new Date().toISOString().slice(0, 16),
    odometer_reading: 0,
    notes: ''
  });

  // Get available dispatches for the selected vehicle
  const availableDispatches = enhancedDispatchLogs.filter(
    dispatch => dispatch.vehicle === formData.vehicle_id && dispatch.status !== 'Delivered'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const fuelData = {
      ...formData,
      dispatch_id: formData.dispatch_id || undefined,
      odometer_reading: formData.odometer_reading || undefined,
      notes: formData.notes || undefined
    };

    onAddFuel(fuelData);
    onClose();
    
    // Reset form
    setFormData({
      vehicle_id: preSelectedVehicleId || '',
      dispatch_id: dispatchId || '',
      fuel_quantity_liters: 0,
      fuel_price_per_liter: 0,
      fueling_date: new Date().toISOString().slice(0, 16),
      odometer_reading: 0,
      notes: ''
    });
  };

  const totalCost = formData.fuel_quantity_liters * formData.fuel_price_per_liter;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Fuel className="w-5 h-5 text-blue-600" />
            <span>Add Fuel Entry</span>
          </DialogTitle>
          <DialogDescription>
            Record fuel consumption and costs for your fleet vehicles
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="vehicle">Vehicle *</Label>
            <Select
              value={formData.vehicle_id}
              onValueChange={(value) => setFormData(prev => ({ ...prev, vehicle_id: value }))}
              required
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a vehicle" />
              </SelectTrigger>
              <SelectContent>
                {vehicles.map((vehicle) => (
                  <SelectItem key={vehicle.id} value={vehicle.vehicle_id}>
                    {vehicle.vehicle_id} - {vehicle.make} {vehicle.model} ({vehicle.license_plate || 'No Plate'})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="fuel_quantity">Fuel Quantity (Liters) *</Label>
              <Input
                id="fuel_quantity"
                type="number"
                step="0.01"
                min="0"
                value={formData.fuel_quantity_liters}
                onChange={(e) => setFormData(prev => ({ ...prev, fuel_quantity_liters: Number(e.target.value) }))}
                required
              />
            </div>
            
            <div>
              <Label htmlFor="fuel_price">Price per Liter (₹) *</Label>
              <Input
                id="fuel_price"
                type="number"
                step="0.01"
                min="0"
                value={formData.fuel_price_per_liter}
                onChange={(e) => setFormData(prev => ({ ...prev, fuel_price_per_liter: Number(e.target.value) }))}
                required
              />
          </div>

          {/* Dispatch Selection - Show available trips for the selected vehicle */}
          {formData.vehicle_id && availableDispatches.length > 0 && (
            <Card className="border-blue-200 bg-blue-50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-blue-800 flex items-center">
                  <Truck className="w-4 h-4 mr-2" />
                  Link to Active Trip (Optional)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Select
                  value={formData.dispatch_id}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, dispatch_id: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an active trip (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No specific trip</SelectItem>
                    {availableDispatches.map((dispatch) => (
                      <SelectItem key={dispatch.id} value={dispatch.id}>
                        {dispatch.chemical_name} → {dispatch.destination} ({dispatch.status})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formData.dispatch_id && (
                  <p className="text-xs text-blue-700 mt-2">
                    This fuel entry will be included in the trip's profitability analysis.
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {formData.vehicle_id && availableDispatches.length === 0 && (
            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="pt-4">
                <div className="flex items-center text-amber-800 text-sm">
                  <AlertCircle className="w-4 h-4 mr-2" />
                  No active trips found for this vehicle. Fuel entry will be recorded as general maintenance.
                </div>
              </CardContent>
            </Card>
          )}
          </div>

          <div>
            <Label>Total Fuel Cost</Label>
            <div className="p-3 bg-blue-50 rounded-md">
              <span className="text-lg font-bold text-blue-600">₹{totalCost.toFixed(2)}</span>
            </div>
          </div>

          <div>
            <Label htmlFor="fueling_date">Fueling Date & Time *</Label>
            <Input
              id="fueling_date"
              type="datetime-local"
              value={formData.fueling_date}
              onChange={(e) => setFormData(prev => ({ ...prev, fueling_date: e.target.value }))}
              required
            />
          </div>

          <div>
            <Label htmlFor="odometer">Odometer Reading (km)</Label>
            <Input
              id="odometer"
              type="number"
              min="0"
              value={formData.odometer_reading}
              onChange={(e) => setFormData(prev => ({ ...prev, odometer_reading: Number(e.target.value) }))}
              placeholder="Optional"
            />
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Additional notes about the fuel entry..."
              rows={3}
            />
          </div>

          <div className="flex space-x-2 justify-end pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!formData.vehicle_id || formData.fuel_quantity_liters <= 0 || formData.fuel_price_per_liter <= 0}>
              Add Fuel Entry
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};