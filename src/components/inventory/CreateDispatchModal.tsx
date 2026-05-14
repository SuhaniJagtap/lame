
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calculator, IndianRupee } from 'lucide-react';
import { ChemicalInventory, Driver, Vehicle } from '@/hooks/useInventory';
import { EnhancedDispatchLog } from '@/hooks/useTripProfitability';

interface CreateDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  chemical: ChemicalInventory | null;
  drivers: Driver[];
  vehicles: Vehicle[];
  onCreate: (data: Omit<EnhancedDispatchLog, 'id' | 'created_at' | 'updated_at'>) => void;
}

export const CreateDispatchModal: React.FC<CreateDispatchModalProps> = ({
  isOpen,
  onClose,
  chemical,
  drivers,
  vehicles,
  onCreate
}) => {
  const [formData, setFormData] = useState({
    quantity: 0,
    vehicle: '',
    driver: '',
    destination: '',
    customer: '',
    dispatch_time: '',
    eta: '',
    status: 'Pending' as const,
    selling_price: 0,
    distance_km: 0,
    duration_hours: 0,
    driver_wage: 0,
    loading_unloading_cost: 0,
    toll_charges: 0
  });

  // Date validation state
  const [dateConstraints, setDateConstraints] = useState({
    minEta: '',
    maxDispatchTime: ''
  });

  // Auto-calculate duration when dispatch_time and eta are filled
  useEffect(() => {
    if (formData.dispatch_time && formData.eta) {
      const dispatchTime = new Date(formData.dispatch_time);
      const etaTime = new Date(formData.eta);
      
      if (etaTime > dispatchTime) {
        const durationMs = etaTime.getTime() - dispatchTime.getTime();
        const durationHours = durationMs / (1000 * 60 * 60);
        
        setFormData(prev => ({ 
          ...prev, 
          duration_hours: Math.round(durationHours * 100) / 100 // Round to 2 decimals
        }));
      }
    }
  }, [formData.dispatch_time, formData.eta]);

  // Update date constraints when dispatch_time changes
  useEffect(() => {
    if (formData.dispatch_time) {
      const dispatchDate = new Date(formData.dispatch_time);
      // Add 1 minute to ensure ETA is after dispatch time
      dispatchDate.setMinutes(dispatchDate.getMinutes() + 1);
      const minEtaString = dispatchDate.toISOString().slice(0, 16);
      setDateConstraints(prev => ({ ...prev, minEta: minEtaString }));
      
      // If current ETA is before new dispatch time, clear it
      if (formData.eta && new Date(formData.eta) <= new Date(formData.dispatch_time)) {
        setFormData(prev => ({ ...prev, eta: '', duration_hours: 0 }));
      }
    } else {
      setDateConstraints(prev => ({ ...prev, minEta: '' }));
    }
  }, [formData.dispatch_time]);

  // Update date constraints when ETA changes
  useEffect(() => {
    if (formData.eta) {
      const etaDate = new Date(formData.eta);
      // Subtract 1 minute to ensure dispatch time is before ETA
      etaDate.setMinutes(etaDate.getMinutes() - 1);
      const maxDispatchString = etaDate.toISOString().slice(0, 16);
      setDateConstraints(prev => ({ ...prev, maxDispatchTime: maxDispatchString }));
      
      // If current dispatch time is after new ETA, clear it
      if (formData.dispatch_time && new Date(formData.dispatch_time) >= new Date(formData.eta)) {
        setFormData(prev => ({ ...prev, dispatch_time: '', duration_hours: 0 }));
      }
    } else {
      setDateConstraints(prev => ({ ...prev, maxDispatchTime: '' }));
    }
  }, [formData.eta]);

  // Auto-fill driver when vehicle is selected
  useEffect(() => {
    if (formData.vehicle && vehicles.length > 0) {
      const selectedVehicleId = formData.vehicle.split(' - ')[0]; // Extract vehicle ID
      const vehicle = vehicles.find(v => v.vehicle_id === selectedVehicleId);
      
      if (vehicle?.driver_id && drivers.length > 0) {
        const assignedDriver = drivers.find(d => d.id === vehicle.driver_id);
        if (assignedDriver) {
          const driverName = `${assignedDriver.first_name} ${assignedDriver.last_name}`;
          if (formData.driver !== driverName) {
            setFormData(prev => ({ ...prev, driver: driverName }));
          }
        }
      }
    }
  }, [formData.vehicle, vehicles, drivers]);

  // Auto-fill vehicle when driver is selected
  useEffect(() => {
    if (formData.driver && drivers.length > 0 && vehicles.length > 0) {
      const selectedDriverName = formData.driver;
      const driver = drivers.find(d => `${d.first_name} ${d.last_name}` === selectedDriverName);
      
      if (driver) {
        const assignedVehicle = vehicles.find(v => v.driver_id === driver.id);
        if (assignedVehicle) {
          const vehicleValue = `${assignedVehicle.vehicle_id} - ${assignedVehicle.license_plate || 'No Plate'}`;
          if (formData.vehicle !== vehicleValue) {
            setFormData(prev => ({ ...prev, vehicle: vehicleValue }));
          }
        }
      }
    }
  }, [formData.driver, drivers, vehicles]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Enhanced validation for required fields
    const requiredFields = [
      { field: 'quantity', name: 'Quantity', value: formData.quantity },
      { field: 'vehicle', name: 'Vehicle', value: formData.vehicle },
      { field: 'driver', name: 'Driver', value: formData.driver },
      { field: 'customer', name: 'Customer', value: formData.customer },
      { field: 'destination', name: 'Destination', value: formData.destination },
      { field: 'dispatch_time', name: 'Dispatch Time', value: formData.dispatch_time },
      { field: 'eta', name: 'ETA', value: formData.eta },
      { field: 'distance_km', name: 'Distance', value: formData.distance_km },
      { field: 'duration_hours', name: 'Duration', value: formData.duration_hours },
      { field: 'selling_price', name: 'Selling Price', value: formData.selling_price }
    ];

    const missingFields = requiredFields.filter(field => 
      !field.value || field.value === 0 || field.value === ''
    );

    if (missingFields.length > 0) {
      alert(`Please fill in all required fields: ${missingFields.map(f => f.name).join(', ')}`);
      return;
    }

    // Validate date consistency
    if (formData.dispatch_time && formData.eta) {
      const dispatchTime = new Date(formData.dispatch_time);
      const etaTime = new Date(formData.eta);
      
      if (etaTime <= dispatchTime) {
        alert('ETA must be after dispatch time. Please correct the dates.');
        return;
      }
    }

    // Validate quantity against available stock
    if (chemical && formData.quantity > chemical.quantity) {
      alert(`Dispatch quantity (${formData.quantity}) cannot exceed available stock (${chemical.quantity})`);
      return;
    }
    
    if (chemical) {
      onCreate({
        batch_number: chemical.batch_number,
        chemical_name: chemical.name,
        unit: chemical.unit,
        profit_margin: 0,
        total_cost: 0,
        ...formData
      });
      onClose();
      setFormData({
        quantity: 0,
        vehicle: '',
        driver: '',
        destination: '',
        customer: '',
        dispatch_time: '',
        eta: '',
        status: 'Pending',
        selling_price: 0,
        distance_km: 0,
        duration_hours: 0,
        driver_wage: 0,
        loading_unloading_cost: 0,
        toll_charges: 0
      });
      // Reset date constraints
      setDateConstraints({
        minEta: '',
        maxDispatchTime: ''
      });
    }
  };

  // Calculate estimated costs
  const materialCost = chemical ? (chemical.cost_per_unit * formData.quantity) : 0;
  const directCosts = formData.driver_wage + formData.loading_unloading_cost + formData.toll_charges;
  const totalEstimatedCosts = materialCost + directCosts;
  const estimatedProfit = formData.selling_price - totalEstimatedCosts;
  const estimatedMargin = formData.selling_price > 0 ? ((estimatedProfit / formData.selling_price) * 100) : 0;

  if (!chemical) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <span>Create Enhanced Dispatch - {chemical.name}</span>
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Dispatch Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Basic Dispatch Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Available Stock</Label>
                <p className="text-sm text-gray-600">
                  {chemical.quantity} {chemical.unit} • Cost per unit: ₹{chemical.cost_per_unit}
                </p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="quantity">Dispatch Quantity *</Label>
                  <Input
                    id="quantity"
                    type="number"
                    max={chemical.quantity}
                    value={formData.quantity}
                    onChange={(e) => setFormData(prev => ({ ...prev, quantity: Number(e.target.value) }))}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="vehicle">Vehicle *</Label>
                  <Select
                    value={formData.vehicle}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, vehicle: value }))}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a vehicle" />
                    </SelectTrigger>
                    <SelectContent>
                      {vehicles.map((vehicle) => (
                        <SelectItem key={vehicle.id} value={`${vehicle.vehicle_id} - ${vehicle.license_plate || 'No Plate'}`}>
                          {vehicle.vehicle_id} - {vehicle.make} {vehicle.model} ({vehicle.license_plate || 'No Plate'})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="driver">Driver *</Label>
                  <Select
                    value={formData.driver}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, driver: value }))}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a driver" />
                    </SelectTrigger>
                    <SelectContent>
                      {drivers.map((driver) => (
                        <SelectItem key={driver.id} value={`${driver.first_name} ${driver.last_name}`}>
                          {driver.first_name} {driver.last_name} {driver.employee_id ? `(${driver.employee_id})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="customer">Customer *</Label>
                  <Input
                    id="customer"
                    value={formData.customer}
                    onChange={(e) => setFormData(prev => ({ ...prev, customer: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="destination">Destination *</Label>
                  <Input
                    id="destination"
                    value={formData.destination}
                    onChange={(e) => setFormData(prev => ({ ...prev, destination: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="dispatch_time">Dispatch Time *</Label>
                  <Input
                    id="dispatch_time"
                    type="datetime-local"
                    value={formData.dispatch_time}
                    max={dateConstraints.maxDispatchTime || undefined}
                    onChange={(e) => setFormData(prev => ({ ...prev, dispatch_time: e.target.value }))}
                    required
                  />
                  {dateConstraints.maxDispatchTime && (
                    <div className="text-xs text-orange-600 mt-1">
                      Must be before selected ETA
                    </div>
                  )}
                </div>
                <div>
                  <Label htmlFor="eta">ETA *</Label>
                  <Input
                    id="eta"
                    type="datetime-local"
                    value={formData.eta}
                    min={dateConstraints.minEta || undefined}
                    onChange={(e) => setFormData(prev => ({ ...prev, eta: e.target.value }))}
                    required
                  />
                  {dateConstraints.minEta && (
                    <div className="text-xs text-blue-600 mt-1">
                      Must be after selected dispatch time
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Trip Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Trip Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="distance">Distance (KM) *</Label>
                  <Input
                    id="distance"
                    type="number"
                    step="0.1"
                    min="0"
                    value={formData.distance_km}
                    onChange={(e) => setFormData(prev => ({ ...prev, distance_km: Number(e.target.value) }))}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="duration">Duration (Hours) *</Label>
                  <div className="relative">
                    <Input
                      id="duration"
                      type="number"
                      step="0.1"
                      min="0"
                      value={formData.duration_hours}
                      onChange={(e) => setFormData(prev => ({ ...prev, duration_hours: Number(e.target.value) }))}
                      required
                      className={formData.dispatch_time && formData.eta ? "bg-blue-50 border-blue-200" : ""}
                    />
                    {formData.dispatch_time && formData.eta && (
                      <div className="absolute -bottom-5 left-0 text-xs text-blue-600">
                        Auto-calculated
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <Label htmlFor="selling_price">Selling Price (₹) *</Label>
                  <Input
                    id="selling_price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.selling_price}
                    onChange={(e) => setFormData(prev => ({ ...prev, selling_price: Number(e.target.value) }))}
                    required
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Cost Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Direct Cost Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="driver_wage">Driver Wage (₹)</Label>
                  <Input
                    id="driver_wage"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.driver_wage}
                    onChange={(e) => setFormData(prev => ({ ...prev, driver_wage: Number(e.target.value) }))}
                  />
                </div>
                <div>
                  <Label htmlFor="loading_cost">Loading/Unloading (₹)</Label>
                  <Input
                    id="loading_cost"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.loading_unloading_cost}
                    onChange={(e) => setFormData(prev => ({ ...prev, loading_unloading_cost: Number(e.target.value) }))}
                  />
                </div>
                <div>
                  <Label htmlFor="toll_charges">Toll Charges (₹)</Label>
                  <Input
                    id="toll_charges"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.toll_charges}
                    onChange={(e) => setFormData(prev => ({ ...prev, toll_charges: Number(e.target.value) }))}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

           {/* Enhanced Profitability Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center space-x-2">
                <Calculator className="w-5 h-5" />
                <span>Enhanced Profitability Preview</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <h4 className="font-medium text-gray-700 mb-2">Revenue</h4>
                    <div className="text-2xl font-bold text-green-600">₹{formData.selling_price.toFixed(2)}</div>
                  </div>
                  <div className="text-center">
                    <h4 className="font-medium text-gray-700 mb-2">Direct Costs</h4>
                    <div className="text-2xl font-bold text-red-600">₹{totalEstimatedCosts.toFixed(2)}</div>
                  </div>
                  <div className="text-center">
                    <h4 className="font-medium text-gray-700 mb-2">Estimated Profit</h4>
                    <div className={`text-2xl font-bold ${estimatedProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      ₹{estimatedProfit.toFixed(2)}
                    </div>
                  </div>
                </div>
                
                <div className="border-t pt-3">
                  <h4 className="font-medium text-gray-700 mb-2">Cost Breakdown</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span>Material Cost:</span>
                        <span>₹{materialCost.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Driver Wage:</span>
                        <span>₹{formData.driver_wage.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Loading/Unloading:</span>
                        <span>₹{formData.loading_unloading_cost.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Toll Charges:</span>
                        <span>₹{formData.toll_charges.toFixed(2)}</span>
                      </div>
                      <div className="border-t pt-1 font-medium">
                        <div className="flex justify-between">
                          <span>Total Direct:</span>
                          <span>₹{totalEstimatedCosts.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="border-t pt-3">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-medium">Estimated Gross Profit:</span>
                    <span className={`text-xl font-bold ${estimatedProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      ₹{estimatedProfit.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-sm text-gray-600">Estimated Margin:</span>
                    <span className={`font-medium ${estimatedMargin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {estimatedMargin.toFixed(1)}%
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    * Final profitability will include fuel and indirect costs (depreciation, insurance, etc.)
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <div className="flex space-x-2 justify-end pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              Create Enhanced Dispatch
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
