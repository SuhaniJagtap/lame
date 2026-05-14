import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Truck, 
  MapPin, 
  Navigation, 
  Fuel, 
  Clock, 
  AlertTriangle,
  Search,
  Filter,
  Plus,
  Settings,
  Calendar,
  Wrench,
  Users,
  Activity,
  Eye,
  UserPlus,
  Map as MapIcon,
  List,
  Edit,
  Calculator
} from 'lucide-react';
import { RouteAssignmentModal } from './RouteAssignmentModal';
import { FleetSettingsModal } from './FleetSettingsModal';
import { FleetFiltersModal } from './FleetFiltersModal';
import { VehicleMapModal } from './VehicleMapModal';
import { ReportIssueModal } from './ReportIssueModal';
import { VehicleSettingsModal } from './VehicleSettingsModal';
import { AddVehicleModal } from './AddVehicleModal';
import { AddDriverModal } from './AddDriverModal';
import { EditVehicleModal } from './EditVehicleModal';
import { DriverAssignmentDropdown } from './DriverAssignmentDropdown';
import { FleetMapView } from './FleetMapView';
import { VehicleCostsModal } from './inventory/VehicleCostsModal';
import { FleetSkeleton } from './skeletons/PageSkeletons';
import { useMaintenanceContext } from '@/contexts/MaintenanceContext';
import { supabase } from '@/integrations/supabase/client';
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useTripProfitability } from '@/hooks/useTripProfitability';
import { PaginationBar } from '@/components/ui/pagination-bar';

const VEHICLES_PAGE_SIZE = 10;

interface Vehicle {
  id: string;
  vehicle_id: string;
  make: string | null;
  model: string | null;
  year: number | null;
  license_plate: string | null;
  vin: string | null;
  status: string;
  current_location: string | null;
  driver_id: string | null;
  fuel_type: string | null;
  capacity_kg: number | null;
  driver?: {
    id: string;
    first_name: string;
    last_name: string;
    status: string;
  };
}

interface Driver {
  id: string;
  first_name: string;
  last_name: string;
  status: string;
}

export const FleetManagement = () => {
  const { getVehicleMaintenanceStatus } = useMaintenanceContext();
  const { customAuth } = useAuth();
  const customSession = customAuth.customSession;
  
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);
  const [isRouteModalOpen, setIsRouteModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isFiltersModalOpen, setIsFiltersModalOpen] = useState(false);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [isReportIssueModalOpen, setIsReportIssueModalOpen] = useState(false);
  const [isVehicleSettingsModalOpen, setIsVehicleSettingsModalOpen] = useState(false);
  const [isAddVehicleModalOpen, setIsAddVehicleModalOpen] = useState(false);
  const [isAddDriverModalOpen, setIsAddDriverModalOpen] = useState(false);
  const [isEditVehicleModalOpen, setIsEditVehicleModalOpen] = useState(false);
  const [isVehicleCostsModalOpen, setIsVehicleCostsModalOpen] = useState(false);
  const [costsSelectedVehicle, setCostsSelectedVehicle] = useState<Vehicle | null>(null);
  const [activeFilters, setActiveFilters] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [currentPage, setCurrentPage] = useState(1);

  // Reset to first page whenever filters or search change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, activeFilters]);
  
  const { updateVehicleOperatingCosts, getVehicleOperatingCosts } = useTripProfitability();

  useEffect(() => {
    const loadData = async () => {
      if (!customSession?.sessionToken) return;
      try {
        // Fetch drivers and vehicles in parallel for consistency
        const [driversRes, vehiclesRes] = await Promise.all([
          rpc('get_drivers', { session_token: customSession.sessionToken }),
          rpc('get_vehicles', { session_token: customSession.sessionToken })
        ]);

        const driversError = (driversRes as any)?.error;
        const vehiclesError = (vehiclesRes as any)?.error;
        if (driversError) throw driversError;
        if (vehiclesError) throw vehiclesError;

        const driversArr = Array.isArray((driversRes as any)?.data) ? (driversRes as any).data : [];
        const vehiclesArr = Array.isArray((vehiclesRes as any)?.data) ? (vehiclesRes as any).data : [];

        // Map vehicles with their assigned driver objects
        const driversById = new Map(driversArr.map((d: any) => [d.id, d]));
        const transformedVehicles = vehiclesArr.map((v: any) => ({
          id: v.id,
          vehicle_id: v.vehicle_id,
          make: v.make,
          model: v.model,
          year: v.year,
          license_plate: v.license_plate,
          vin: v.vin,
          status: v.status,
          current_location: v.current_location,
          driver_id: v.driver_id,
          fuel_type: v.fuel_type,
          capacity_kg: v.capacity_kg,
          driver: v.driver_id ? (driversById.get(v.driver_id) || null) : null
        }));

        setDrivers(driversArr);
        setVehicles(transformedVehicles);
      } catch (err) {
        console.error('Error loading fleet data:', err);
        toast.error('Failed to load fleet data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [customSession?.sessionToken]);

  const fetchVehicles = async () => {
    if (!customSession?.sessionToken) return;
    
    try {
      const { data, error } = await rpc('get_vehicles', {
        session_token: customSession.sessionToken
      });

      if (error) {
        console.error('Error fetching vehicles:', error);
        toast.error('Failed to load vehicles');
        return;
      }

      // Transform the data to match the expected structure
      const rows = Array.isArray(data) ? data : [];
      
      // Map driver data using the current drivers array
      const transformedData = rows.map((vehicle: any) => {
        let driverData = null;
        
        if (vehicle.driver_id) {
          // Find driver from the drivers array
          driverData = drivers.find(driver => driver.id === vehicle.driver_id) || null;
        }

        return {
          id: vehicle.id,
          vehicle_id: vehicle.vehicle_id,
          make: vehicle.make,
          model: vehicle.model,
          year: vehicle.year,
          license_plate: vehicle.license_plate,
          vin: vehicle.vin,
          status: vehicle.status,
          current_location: vehicle.current_location,
          driver_id: vehicle.driver_id,
          fuel_type: vehicle.fuel_type,
          capacity_kg: vehicle.capacity_kg,
          driver: driverData
        };
      });

      setVehicles(transformedData);
    } catch (error) {
      console.error('Error fetching vehicles:', error);
      toast.error('Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  };

  // Re-map driver data when drivers array changes
  useEffect(() => {
    if (vehicles.length > 0 && drivers.length > 0) {
      const updatedVehicles = vehicles.map(vehicle => ({
        ...vehicle,
        driver: vehicle.driver_id ? drivers.find(d => d.id === vehicle.driver_id) || null : null
      }));
      setVehicles(updatedVehicles);
    }
  }, [drivers]);

  const fetchDrivers = async () => {
    if (!customSession?.sessionToken) return;
    
    try {
      const { data, error } = await supabase.rpc('get_drivers', {
        session_token: customSession.sessionToken
      });

      if (error) {
        console.error('Error fetching drivers:', error);
        toast.error('Failed to fetch drivers');
        return;
      }

      setDrivers(data || []);
    } catch (error) {
      console.error('Error fetching drivers:', error);
      toast.error('Failed to fetch drivers');
    }
  };

  const handleDriverAdded = () => {
    fetchDrivers(); // Refresh drivers list when a new driver is added
  };

  const handleAssignmentChange = async () => {
    // Refresh both drivers and vehicles in parallel to maintain consistency
    try {
      const [driversRes, vehiclesRes] = await Promise.all([
        rpc('get_drivers', { session_token: customSession?.sessionToken }),
        rpc('get_vehicles', { session_token: customSession?.sessionToken })
      ]);

      if (!driversRes.error && !vehiclesRes.error) {
        const driversArr = Array.isArray(driversRes.data) ? driversRes.data : [];
        const vehiclesArr = Array.isArray(vehiclesRes.data) ? vehiclesRes.data : [];
        
        // Map vehicles with their assigned driver objects
        const driversById = new Map(driversArr.map((d: any) => [d.id, d]));
        const transformedVehicles = vehiclesArr.map((v: any) => ({
          id: v.id,
          vehicle_id: v.vehicle_id,
          make: v.make,
          model: v.model,
          year: v.year,
          license_plate: v.license_plate,
          vin: v.vin,
          status: v.status,
          current_location: v.current_location,
          driver_id: v.driver_id,
          fuel_type: v.fuel_type,
          capacity_kg: v.capacity_kg,
          driver: v.driver_id ? (driversById.get(v.driver_id) || null) : null
        }));

        setDrivers(driversArr);
        setVehicles(transformedVehicles);
      }
    } catch (error) {
      console.error('Error refreshing data after assignment change:', error);
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'in_transit': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'available': return 'bg-green-100 text-green-800 border-green-200';
      case 'maintenance': return 'bg-red-100 text-red-800 border-red-200';
      case 'out_of_service': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const handleAssignRoute = (vehicleId: string, routeData: any) => {
    console.log('Route assigned:', { vehicleId, routeData });
    toast.success(`Route "${routeData.routeName}" assigned to vehicle ${vehicleId} successfully!`);
  };

  const handleApplyFilters = (filters: any) => {
    setActiveFilters(filters);
    console.log('Filters applied:', filters);
  };

  const getFilteredVehicles = () => {
    let filtered = vehicles;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(vehicle => 
        vehicle.vehicle_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (vehicle.driver && `${vehicle.driver.first_name} ${vehicle.driver.last_name}`.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (vehicle.make && vehicle.make.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Apply status filter
    if (activeFilters?.status?.length > 0) {
      filtered = filtered.filter(vehicle => 
        activeFilters.status.includes(vehicle.status?.toLowerCase().replace(' ', '_'))
      );
    }

    return filtered;
  };

  const handleViewOnMap = () => {
    if (!selectedVehicle) return;
    setIsMapModalOpen(true);
  };

  const handleUpdateRoute = () => {
    if (!selectedVehicle) return;
    setIsRouteModalOpen(true);
  };

  const handleReportIssue = () => {
    if (!selectedVehicle) return;
    setIsReportIssueModalOpen(true);
  };

  const handleVehicleSettings = () => {
    if (!selectedVehicle) return;
    setIsVehicleSettingsModalOpen(true);
  };

  const handleEditVehicle = () => {
    if (!selectedVehicle) return;
    setIsEditVehicleModalOpen(true);
  };

  const filteredVehicles = getFilteredVehicles();
  const paginatedVehicles = filteredVehicles.slice(
    (currentPage - 1) * VEHICLES_PAGE_SIZE,
    currentPage * VEHICLES_PAGE_SIZE,
  );
  const activeFiltersCount = activeFilters ? 
    (activeFilters.status?.length || 0) + 
    (activeFilters.cargoType?.length || 0) + 
    (activeFilters.location ? 1 : 0) + 
    (activeFilters.fuelLevel ? 1 : 0) + 
    (activeFilters.driver ? 1 : 0) + 
    (activeFilters.route ? 1 : 0) : 0;

  const selectedVehicleData = vehicles.find(v => v.id === selectedVehicle);

  // Calculate fleet statistics
  const fleetStats = {
    total: vehicles.length,
    active: vehicles.filter(v => v.status === 'in_transit' || v.status === 'loading').length,
    available: vehicles.filter(v => v.status === 'available').length,
    maintenance: vehicles.filter(v => v.status === 'maintenance').length,
    outOfService: vehicles.filter(v => v.status === 'out_of_service').length
  };

  if (loading) {
    return <FleetSkeleton />;
  }

  return (
    <div className="space-y-8 p-6 bg-gray-50/50 min-h-screen">
      {/* Header Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex flex-col space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Truck className="w-6 h-6 text-blue-600" />
                </div>
                Fleet Management
              </h1>
              <p className="text-gray-600">Real-time tracking and management of your chemical transport fleet</p>
            </div>
          </div>

          {/* Button Groups */}
          <div className="flex flex-wrap items-center gap-3">
            {/* View Mode Toggle Group */}
            <div className="flex items-center bg-gray-100 rounded-lg p-1 shadow-sm">
              <Button
                size="sm"
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                onClick={() => setViewMode('list')}
                className="px-4 py-2 h-9 text-sm font-medium"
              >
                <List className="w-4 h-4 mr-2" />
                List
              </Button>
              <Button
                size="sm"
                variant={viewMode === 'map' ? 'default' : 'ghost'}
                onClick={() => setViewMode('map')}
                className="px-4 py-2 h-9 text-sm font-medium"
              >
                <MapIcon className="w-4 h-4 mr-2" />
                Map
              </Button>
            </div>

            {/* Action Buttons - Reorganized Layout */}
            <div className="flex flex-col gap-3">
              {/* First Row: Add Vehicle and Add Driver */}
              <div className="flex items-center gap-3">
                <Button 
                  onClick={() => setIsAddVehicleModalOpen(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm px-4 py-2 h-9 font-medium"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Vehicle
                </Button>
                
                <Button 
                  onClick={() => setIsAddDriverModalOpen(true)}
                  className="bg-green-600 hover:bg-green-700 text-white shadow-sm px-4 py-2 h-9 font-medium"
                >
                  <UserPlus className="w-4 h-4 mr-2" />
                  Add Driver
                </Button>
              </div>

              {/* Second Row: Assign Route and Settings */}
              <div className="flex items-center gap-3">
                <Button 
                  onClick={() => setIsRouteModalOpen(true)}
                  variant="outline"
                  className="border-blue-200 text-blue-700 hover:bg-blue-50 px-4 py-2 h-9 font-medium shadow-sm"
                >
                  <Navigation className="w-4 h-4 mr-2" />
                  Assign Route
                </Button>
                
                <Button 
                  variant="outline" 
                  onClick={() => setIsSettingsModalOpen(true)}
                  className="border-gray-200 text-gray-700 hover:bg-gray-50 px-4 py-2 h-9 font-medium shadow-sm"
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Settings
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Fleet Statistics */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-6">
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-600 text-sm font-medium">Total Vehicles</p>
                <p className="text-2xl font-bold text-blue-900">{fleetStats.total}</p>
              </div>
              <Activity className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          <div className="bg-green-50 rounded-lg p-4 border border-green-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-600 text-sm font-medium">Active</p>
                <p className="text-2xl font-bold text-green-900">{fleetStats.active}</p>
              </div>
              <Truck className="w-8 h-8 text-green-600" />
            </div>
          </div>
          <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-yellow-600 text-sm font-medium">Available</p>
                <p className="text-2xl font-bold text-yellow-900">{fleetStats.available}</p>
              </div>
              <Clock className="w-8 h-8 text-yellow-600" />
            </div>
          </div>
          <div className="bg-red-50 rounded-lg p-4 border border-red-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-red-600 text-sm font-medium">Maintenance</p>
                <p className="text-2xl font-bold text-red-900">{fleetStats.maintenance}</p>
              </div>
              <Wrench className="w-8 h-8 text-red-600" />
            </div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Out of Service</p>
                <p className="text-2xl font-bold text-gray-900">{fleetStats.outOfService}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-gray-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Map View */}
      {viewMode === 'map' && (
        <FleetMapView
          vehicles={filteredVehicles}
          onVehicleSelect={setSelectedVehicle}
          selectedVehicle={selectedVehicle}
        />
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <>
          {/* Search and Filter Section */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search vehicles, drivers, or make/model..."
                  className="pl-10 bg-gray-50 border-gray-200 focus:bg-white transition-colors"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button 
                variant="outline" 
                className="flex items-center gap-2 min-w-fit"
                onClick={() => setIsFiltersModalOpen(true)}
              >
                <Filter className="w-4 h-4" />
                <span>Filters</span>
                {activeFiltersCount > 0 && (
                  <Badge variant="secondary" className="ml-1 bg-blue-100 text-blue-800">
                    {activeFiltersCount}
                  </Badge>
                )}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
            {/* Vehicle List */}
            <div className="xl:col-span-3">
              <Card className="shadow-sm border-gray-100">
                <CardHeader className="bg-gray-50/50 border-b border-gray-100">
                  <CardTitle className="flex items-center gap-3">
                    <Truck className="w-5 h-5 text-blue-600" />
                    <span>Fleet Vehicles ({filteredVehicles.length})</span>
                    {activeFiltersCount > 0 && (
                      <Badge variant="outline" className="text-xs border-blue-200 text-blue-700">
                        {activeFiltersCount} filters applied
                      </Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {filteredVehicles.length === 0 ? (
                    <div className="text-center py-12 px-6">
                      <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Truck className="w-10 h-10 text-gray-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">No vehicles found</h3>
                      <p className="text-gray-600 mb-6 max-w-md mx-auto">
                        {vehicles.length === 0 
                          ? "Get started by adding your first vehicle to the fleet."
                          : "Try adjusting your search or filters to find vehicles."
                        }
                      </p>
                      {vehicles.length === 0 && (
                        <Button onClick={() => setIsAddVehicleModalOpen(true)} className="bg-blue-600 hover:bg-blue-700">
                          <Plus className="w-4 h-4 mr-2" />
                          Add First Vehicle
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {paginatedVehicles.map((vehicle) => {
                        const maintenanceStatus = getVehicleMaintenanceStatus(vehicle.vehicle_id);
                        const isSelected = selectedVehicle === vehicle.id;
                        
                        return (
                          <div
                            key={vehicle.id}
                            className={`p-6 cursor-pointer transition-all duration-200 hover:bg-gray-50 ${
                              isSelected
                                ? 'bg-blue-50 border-l-4 border-l-blue-500'
                                : ''
                            }`}
                            onClick={() => setSelectedVehicle(vehicle.id)}
                          >
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                                  isSelected ? 'bg-blue-100' : 'bg-gray-100'
                                }`}>
                                  <Truck className={`w-6 h-6 ${
                                    isSelected ? 'text-blue-600' : 'text-gray-600'
                                  }`} />
                                </div>
                                <div>
                                  <h3 className="font-semibold text-gray-900 text-lg">{vehicle.vehicle_id}</h3>
                                  <p className="text-gray-600 text-sm">
                                    {vehicle.driver ? `${vehicle.driver.first_name} ${vehicle.driver.last_name}` : 'No driver assigned'}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge className={`${getStatusBadgeColor(vehicle.status)} border font-medium`}>
                                  {vehicle.status?.replace('_', ' ') || 'Unknown'}
                                </Badge>
                                {maintenanceStatus.hasOverdue && (
                                  <Badge variant="destructive" className="flex items-center gap-1 animate-pulse">
                                    <AlertTriangle className="w-3 h-3" />
                                    <span className="text-xs">Overdue</span>
                                  </Badge>
                                )}
                                {maintenanceStatus.upcomingCount > 0 && !maintenanceStatus.hasOverdue && (
                                  <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    <span className="text-xs">{maintenanceStatus.upcomingCount}</span>
                                  </Badge>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-gray-400" />
                                <span className="text-gray-600 truncate">
                                  {vehicle.current_location || 'Location not set'}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Truck className="w-4 h-4 text-gray-400" />
                                <span className="text-gray-600 truncate">
                                  {vehicle.make && vehicle.model ? `${vehicle.make} ${vehicle.model}` : 'Model not set'}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Fuel className="w-4 h-4 text-gray-400" />
                                <span className="text-gray-600">
                                  {vehicle.fuel_type ? vehicle.fuel_type.charAt(0).toUpperCase() + vehicle.fuel_type.slice(1) : 'Fuel type not set'}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Users className="w-4 h-4 text-gray-400" />
                                <span className="text-gray-600">
                                  {vehicle.capacity_kg ? `${vehicle.capacity_kg} kg` : 'Capacity not set'}
                                </span>
                              </div>
                            </div>

                            {maintenanceStatus.nextDue && (
                              <div className="mt-4 pt-4 border-t border-gray-100">
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                  <Wrench className="w-3 h-3" />
                                  <span>Next maintenance: {new Date(maintenanceStatus.nextDue).toLocaleDateString()}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <PaginationBar
                    page={currentPage}
                    pageSize={VEHICLES_PAGE_SIZE}
                    totalItems={filteredVehicles.length}
                    onPageChange={setCurrentPage}
                    className="border-t border-gray-100"
                  />
                </CardContent>
              </Card>
            </div>

            {/* Vehicle Details Panel */}
            <div className="xl:col-span-1">
              {selectedVehicle ? (
                <div className="space-y-6">
                  {/* Selected Vehicle Details */}
                  <Card className="shadow-sm border-gray-100">
                    <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100 border-b border-blue-100">
                      <CardTitle className="text-blue-900">Vehicle Details</CardTitle>
                    </CardHeader>
                    <CardContent className="p-6">
                      {(() => {
                        const vehicle = vehicles.find(v => v.id === selectedVehicle);
                        if (!vehicle) return null;
                        
                        const maintenanceStatus = getVehicleMaintenanceStatus(vehicle.vehicle_id);
                        
                        return (
                          <div className="space-y-6">
                             <div className="text-center p-4 bg-gray-50 rounded-xl border border-gray-100">
                               <div className="w-16 h-16 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                                 <Truck className="w-8 h-8 text-blue-600" />
                               </div>
                               <h3 className="font-bold text-xl text-gray-900 mb-3">{vehicle.vehicle_id}</h3>
                               <div className="space-y-2">
                                 <p className="text-sm text-gray-600 font-medium">Driver Assignment</p>
                                 <DriverAssignmentDropdown
                                   vehicleId={vehicle.vehicle_id}
                                   vehicleDbId={vehicle.id}
                          currentDriver={vehicle.driver}
                           availableDrivers={drivers.filter(d => d.status === 'active' && (!vehicles.some(v => v.driver_id === d.id && v.id !== vehicle.id)))}
                          onAssignmentChange={handleAssignmentChange}
                                 />
                               </div>
                             </div>

                            <div className="space-y-4">
                              <div className="flex justify-between items-center">
                                <span className="text-gray-600 font-medium">Status</span>
                                <Badge className={`${getStatusBadgeColor(vehicle.status)} border`}>
                                  {vehicle.status?.replace('_', ' ') || 'Unknown'}
                                </Badge>
                              </div>
                              <div className="space-y-3 text-sm">
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Make/Model</span>
                                  <span className="font-medium text-right">
                                    {vehicle.make && vehicle.model ? `${vehicle.make} ${vehicle.model}` : 'Not set'}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Fuel Type</span>
                                  <span className="font-medium">
                                    {vehicle.fuel_type ? vehicle.fuel_type.charAt(0).toUpperCase() + vehicle.fuel_type.slice(1) : 'Not set'}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Capacity</span>
                                  <span className="font-medium">
                                    {vehicle.capacity_kg ? `${vehicle.capacity_kg} kg` : 'Not set'}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Location</span>
                                  <span className="font-medium text-right">
                                    {vehicle.current_location || 'Not set'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Maintenance Status Section */}
                            {(maintenanceStatus.hasOverdue || maintenanceStatus.nextDue || maintenanceStatus.upcomingCount > 0) && (
                              <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                                <h4 className="font-semibold mb-3 flex items-center gap-2 text-gray-900">
                                  <Wrench className="w-4 h-4" />
                                  <span>Maintenance</span>
                                </h4>
                                <div className="space-y-3">
                                  {maintenanceStatus.hasOverdue && (
                                    <div className="flex items-center gap-2 p-2 bg-red-50 rounded-lg border border-red-200">
                                      <AlertTriangle className="w-4 h-4 text-red-600" />
                                      <span className="text-sm text-red-800 font-medium">Overdue maintenance</span>
                                    </div>
                                  )}
                                  {maintenanceStatus.upcomingCount > 0 && (
                                    <div className="flex items-center gap-2 p-2 bg-yellow-50 rounded-lg border border-yellow-200">
                                      <Calendar className="w-4 h-4 text-yellow-600" />
                                      <span className="text-sm text-yellow-800">
                                        {maintenanceStatus.upcomingCount} upcoming this week
                                      </span>
                                    </div>
                                  )}
                                  {maintenanceStatus.nextDue && (
                                    <div className="text-sm text-gray-600">
                                      Next due: {new Date(maintenanceStatus.nextDue).toLocaleDateString()}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </CardContent>
                  </Card>

                  {/* Quick Actions */}
                  <Card className="shadow-sm border-gray-100">
                    <CardHeader className="bg-gray-50 border-b border-gray-100">
                      <CardTitle className="text-gray-900">Quick Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 space-y-2">
                      <Button 
                        className="w-full justify-start bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200" 
                        variant="outline"
                        onClick={handleViewOnMap}
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        View on Map
                      </Button>
                      <Button 
                        className="w-full justify-start" 
                        variant="outline"
                        onClick={handleEditVehicle}
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Edit Vehicle
                      </Button>
                      <Button 
                        className="w-full justify-start" 
                        variant="outline"
                        onClick={handleUpdateRoute}
                      >
                        <Navigation className="w-4 h-4 mr-2" />
                        Update Route
                      </Button>
                      <Button 
                        className="w-full justify-start" 
                        variant="outline"
                        onClick={handleReportIssue}
                      >
                        <AlertTriangle className="w-4 h-4 mr-2" />
                        Report Issue
                      </Button>
                      <Button 
                        className="w-full justify-start" 
                        variant="outline"
                        onClick={handleVehicleSettings}
                      >
                        <Settings className="w-4 h-4 mr-2" />
                        Vehicle Settings
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <Card className="shadow-sm border-gray-100 h-fit">
                  <CardContent className="p-8 text-center">
                    <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Truck className="w-10 h-10 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Select a Vehicle</h3>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      Click on any vehicle from the list to view detailed information and available actions.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </>
      )}

      {/* Modals */}
      <AddVehicleModal
        isOpen={isAddVehicleModalOpen}
        onClose={() => setIsAddVehicleModalOpen(false)}
        onVehicleAdded={fetchVehicles}
        drivers={drivers}
      />

      <AddDriverModal
        isOpen={isAddDriverModalOpen}
        onClose={() => setIsAddDriverModalOpen(false)}
        onDriverAdded={handleDriverAdded}
      />

      <RouteAssignmentModal
        isOpen={isRouteModalOpen}
        onClose={() => setIsRouteModalOpen(false)}
        vehicles={vehicles.map(v => ({
          id: v.vehicle_id,
          driver: v.driver ? `${v.driver.first_name} ${v.driver.last_name}` : 'No driver',
          status: v.status || 'Unknown',
          currentLocation: v.current_location || 'Location not set',
          destination: 'Not assigned',
          cargo: 'Chemical Transport'
        }))}
        onAssignRoute={handleAssignRoute}
      />

      <FleetSettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
      />

      <FleetFiltersModal
        isOpen={isFiltersModalOpen}
        onClose={() => setIsFiltersModalOpen(false)}
        onApplyFilters={handleApplyFilters}
      />

      {selectedVehicleData && (
        <>
          <VehicleMapModal
            isOpen={isMapModalOpen}
            onClose={() => setIsMapModalOpen(false)}
            vehicle={{
              id: selectedVehicleData.vehicle_id,
              driver: selectedVehicleData.driver ? `${selectedVehicleData.driver.first_name} ${selectedVehicleData.driver.last_name}` : 'No driver',
              currentLocation: selectedVehicleData.current_location || 'Location not set',
              destination: 'Not assigned',
              status: selectedVehicleData.status || 'Unknown'
            }}
          />

          <ReportIssueModal
            isOpen={isReportIssueModalOpen}
            onClose={() => setIsReportIssueModalOpen(false)}
            vehicle={{
              id: selectedVehicleData.vehicle_id,
              driver: selectedVehicleData.driver ? `${selectedVehicleData.driver.first_name} ${selectedVehicleData.driver.last_name}` : 'No driver'
            }}
            onIssueCreated={() => {
              toast.success('Issue reported successfully and added to issues management system');
            }}
          />

          <VehicleSettingsModal
            isOpen={isVehicleSettingsModalOpen}
            onClose={() => setIsVehicleSettingsModalOpen(false)}
            vehicle={{
              id: selectedVehicleData.vehicle_id,
              dbId: selectedVehicleData.id,
              driver: selectedVehicleData.driver ? `${selectedVehicleData.driver.first_name} ${selectedVehicleData.driver.last_name}` : 'No driver',
              status: selectedVehicleData.status || 'Unknown',
              fuel: '0%'
            }}
            onVehicleUpdated={fetchVehicles}
          />

          <EditVehicleModal
            isOpen={isEditVehicleModalOpen}
            onClose={() => setIsEditVehicleModalOpen(false)}
            vehicle={selectedVehicleData}
            drivers={drivers}
            onVehicleUpdated={fetchVehicles}
          />
          
          <VehicleCostsModal
            isOpen={isVehicleCostsModalOpen}
            onClose={() => {
              setIsVehicleCostsModalOpen(false);
              setCostsSelectedVehicle(null);
            }}
            vehicle={costsSelectedVehicle}
            existingCosts={costsSelectedVehicle ? getVehicleOperatingCosts(costsSelectedVehicle.vehicle_id) : undefined}
            onUpdateCosts={updateVehicleOperatingCosts}
          />
        </>
      )}
    </div>
  );
};
