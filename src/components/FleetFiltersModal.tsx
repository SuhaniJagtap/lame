
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';

interface FleetFiltersModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyFilters: (filters: any) => void;
}

export const FleetFiltersModal: React.FC<FleetFiltersModalProps> = ({
  isOpen,
  onClose,
  onApplyFilters
}) => {
  const [filters, setFilters] = useState({
    status: [] as string[],
    location: '',
    fuelLevel: '',
    cargoType: [] as string[],
    driver: '',
    route: ''
  });

  const statusOptions = [
    { id: 'in-transit', label: 'In Transit', color: 'blue' },
    { id: 'loading', label: 'Loading', color: 'yellow' },
    { id: 'maintenance', label: 'Maintenance', color: 'red' },
    { id: 'available', label: 'Available', color: 'green' }
  ];

  const cargoTypes = [
    'Industrial Acids (Class 8)',
    'Organic Solvents (Class 3)',
    'Compressed Gases (Class 2)',
    'Flammable Liquids (Class 3)',
    'Oxidizers (Class 5.1)',
    'Corrosives (Class 8)'
  ];

  const locations = [
    'Ahmedabad',
    'Mumbai',
    'Pune',
    'Bangalore',
    'Chennai',
    'Delhi',
    'Hyderabad'
  ];

  const routes = [
    'Route-01', 'Route-02', 'Route-03', 'Route-04', 'Route-05',
    'Route-06', 'Route-07', 'Route-08', 'Route-09', 'Route-10',
    'Route-11', 'Route-12', 'Route-13', 'Route-14', 'Route-15'
  ];

  const handleStatusChange = (statusId: string, checked: boolean) => {
    setFilters(prev => ({
      ...prev,
      status: checked 
        ? [...prev.status, statusId]
        : prev.status.filter(s => s !== statusId)
    }));
  };

  const handleCargoTypeChange = (cargoType: string, checked: boolean) => {
    setFilters(prev => ({
      ...prev,
      cargoType: checked 
        ? [...prev.cargoType, cargoType]
        : prev.cargoType.filter(c => c !== cargoType)
    }));
  };

  const handleApplyFilters = () => {
    onApplyFilters(filters);
    onClose();
  };

  const handleClearFilters = () => {
    setFilters({
      status: [],
      location: '',
      fuelLevel: '',
      cargoType: [],
      driver: '',
      route: ''
    });
  };

  const getActiveFiltersCount = () => {
    return filters.status.length + 
           filters.cargoType.length + 
           (filters.location ? 1 : 0) + 
           (filters.fuelLevel ? 1 : 0) + 
           (filters.driver ? 1 : 0) + 
           (filters.route ? 1 : 0);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Filter Fleet</span>
            {getActiveFiltersCount() > 0 && (
              <Badge variant="secondary">
                {getActiveFiltersCount()} active filters
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Vehicle Status */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Vehicle Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                {statusOptions.map((option) => (
                  <div key={option.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={option.id}
                      checked={filters.status.includes(option.id)}
                      onCheckedChange={(checked) => 
                        handleStatusChange(option.id, checked as boolean)
                      }
                    />
                    <Label htmlFor={option.id} className="flex items-center space-x-2">
                      <span className={`w-2 h-2 rounded-full bg-${option.color}-500`}></span>
                      <span>{option.label}</span>
                    </Label>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Location & Route */}
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Location</CardTitle>
              </CardHeader>
              <CardContent>
                <Select value={filters.location} onValueChange={(value) => 
                  setFilters(prev => ({ ...prev, location: value }))
                }>
                  <SelectTrigger>
                    <SelectValue placeholder="Select location" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map((location) => (
                      <SelectItem key={location} value={location}>
                        {location}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Route</CardTitle>
              </CardHeader>
              <CardContent>
                <Select value={filters.route} onValueChange={(value) => 
                  setFilters(prev => ({ ...prev, route: value }))
                }>
                  <SelectTrigger>
                    <SelectValue placeholder="Select route" />
                  </SelectTrigger>
                  <SelectContent>
                    {routes.map((route) => (
                      <SelectItem key={route} value={route}>
                        {route}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>
          </div>

          {/* Fuel Level */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Fuel Level</CardTitle>
            </CardHeader>
            <CardContent>
              <Select value={filters.fuelLevel} onValueChange={(value) => 
                setFilters(prev => ({ ...prev, fuelLevel: value }))
              }>
                <SelectTrigger>
                  <SelectValue placeholder="Select fuel level range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="critical">Critical (&lt; 25%)</SelectItem>
                  <SelectItem value="low">Low (25% - 50%)</SelectItem>
                  <SelectItem value="medium">Medium (50% - 75%)</SelectItem>
                  <SelectItem value="high">High (&gt; 75%)</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Cargo Type */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Cargo Type</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {cargoTypes.map((cargoType) => (
                  <div key={cargoType} className="flex items-center space-x-2">
                    <Checkbox
                      id={cargoType}
                      checked={filters.cargoType.includes(cargoType)}
                      onCheckedChange={(checked) => 
                        handleCargoTypeChange(cargoType, checked as boolean)
                      }
                    />
                    <Label htmlFor={cargoType} className="text-sm">
                      {cargoType}
                    </Label>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Active Filters Summary */}
          {getActiveFiltersCount() > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center justify-between">
                  <span>Active Filters</span>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={handleClearFilters}
                    className="text-red-600 hover:text-red-700"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Clear All
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {filters.status.map((status) => (
                    <Badge key={status} variant="secondary">
                      Status: {statusOptions.find(s => s.id === status)?.label}
                    </Badge>
                  ))}
                  {filters.location && (
                    <Badge variant="secondary">Location: {filters.location}</Badge>
                  )}
                  {filters.route && (
                    <Badge variant="secondary">Route: {filters.route}</Badge>
                  )}
                  {filters.fuelLevel && (
                    <Badge variant="secondary">Fuel: {filters.fuelLevel}</Badge>
                  )}
                  {filters.cargoType.map((cargo) => (
                    <Badge key={cargo} variant="secondary">
                      Cargo: {cargo.split('(')[0].trim()}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <Separator />

        <div className="flex justify-between">
          <Button variant="outline" onClick={handleClearFilters}>
            Clear All Filters
          </Button>
          <div className="flex space-x-3">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleApplyFilters}>
              Apply Filters ({getActiveFiltersCount()})
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
