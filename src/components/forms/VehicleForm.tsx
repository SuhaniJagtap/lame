
import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface VehicleFormData {
  vehicleId: string;
  make: string;
  model: string;
  year: string;
  licensePlate: string;
  vin: string;
  fuelType: string;
  capacityKg: string;
  status: string;
  currentLocation: string;
  driverId: string;
}

interface VehicleFormProps {
  formData: VehicleFormData;
  onChange: (field: keyof VehicleFormData, value: string) => void;
  errors: Partial<Record<keyof VehicleFormData, string>>;
  drivers: Array<{ id: string; first_name: string; last_name: string }>;
}

export const VehicleForm: React.FC<VehicleFormProps> = ({ formData, onChange, errors, drivers }) => {
  const vehicleMakes = [
    'Tata', 'Ashok Leyland', 'Mahindra', 'Volvo', 'Eicher', 'BharatBenz'
  ];

  return (
    <div className="space-y-6">
      {/* Vehicle Identification */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Vehicle Identification</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="vehicleId" className="text-sm font-medium">
              Vehicle ID <span className="text-red-500">*</span>
            </Label>
            <Input
              id="vehicleId"
              placeholder="e.g., GJ-01-AB-1234"
              value={formData.vehicleId}
              onChange={(e) => onChange('vehicleId', e.target.value)}
              className={errors.vehicleId ? 'border-red-500' : ''}
            />
            {errors.vehicleId && <p className="text-sm text-red-500">{errors.vehicleId}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="licensePlate" className="text-sm font-medium">License Plate</Label>
            <Input
              id="licensePlate"
              placeholder="e.g., GJ01AB1234"
              value={formData.licensePlate}
              onChange={(e) => onChange('licensePlate', e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="vin" className="text-sm font-medium">VIN Number</Label>
          <Input
            id="vin"
            placeholder="Vehicle Identification Number"
            value={formData.vin}
            onChange={(e) => onChange('vin', e.target.value)}
          />
        </div>
      </div>

      {/* Vehicle Specifications */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Vehicle Specifications</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="make" className="text-sm font-medium">
              Make <span className="text-red-500">*</span>
            </Label>
            <Select value={formData.make} onValueChange={(value) => onChange('make', value)}>
              <SelectTrigger className={errors.make ? 'border-red-500' : ''}>
                <SelectValue placeholder="Select make" />
              </SelectTrigger>
              <SelectContent>
                {vehicleMakes.map((make) => (
                  <SelectItem key={make} value={make}>{make}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.make && <p className="text-sm text-red-500">{errors.make}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="model" className="text-sm font-medium">
              Model <span className="text-red-500">*</span>
            </Label>
            <Input
              id="model"
              placeholder="e.g., Prima"
              value={formData.model}
              onChange={(e) => onChange('model', e.target.value)}
              className={errors.model ? 'border-red-500' : ''}
            />
            {errors.model && <p className="text-sm text-red-500">{errors.model}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="year" className="text-sm font-medium">Year</Label>
            <Input
              id="year"
              type="number"
              placeholder="e.g., 2023"
              value={formData.year}
              onChange={(e) => onChange('year', e.target.value)}
              min="1990"
              max="2025"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="fuelType" className="text-sm font-medium">Fuel Type</Label>
            <Select value={formData.fuelType} onValueChange={(value) => onChange('fuelType', value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="diesel">Diesel</SelectItem>
                <SelectItem value="petrol">Petrol</SelectItem>
                <SelectItem value="cng">CNG</SelectItem>
                <SelectItem value="electric">Electric</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="capacityKg" className="text-sm font-medium">Capacity (kg)</Label>
            <Input
              id="capacityKg"
              type="number"
              placeholder="e.g., 25000"
              value={formData.capacityKg}
              onChange={(e) => onChange('capacityKg', e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Assignment & Location */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Assignment & Location</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="status" className="text-sm font-medium">Status</Label>
            <Select value={formData.status} onValueChange={(value) => onChange('status', value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="in_transit">In Transit</SelectItem>
                <SelectItem value="maintenance">Maintenance</SelectItem>
                <SelectItem value="out_of_service">Out of Service</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="driver" className="text-sm font-medium">Assigned Driver</Label>
            <Select value={formData.driverId} onValueChange={(value) => onChange('driverId', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select driver (optional)" />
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
          <Input
            id="currentLocation"
            placeholder="e.g., Mumbai Depot"
            value={formData.currentLocation}
            onChange={(e) => onChange('currentLocation', e.target.value)}
          />
        </div>
      </div>
    </div>
  );
};
