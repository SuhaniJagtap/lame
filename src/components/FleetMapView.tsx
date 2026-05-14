/// <reference types="@types/google.maps" />
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  MapPin, 
  AlertTriangle, 
  Truck, 
  Navigation,
  Maximize2,
  Minimize2,
  RefreshCw,
  Filter
} from 'lucide-react';
/// <reference types="google.maps" />

interface Vehicle {
  id: string;
  vehicle_id: string;
  make: string | null;
  model: string | null;
  status: string;
  current_location: string | null;
  driver_id: string | null;
  fuel_type: string | null;
  capacity_kg: number | null;
  driver?: {
    first_name: string;
    last_name: string;
  };
}

interface FleetMapViewProps {
  vehicles: Vehicle[];
  onVehicleSelect?: (vehicleId: string) => void;
  selectedVehicle?: string | null;
}

declare global {
  interface Window {
    google: typeof google;
  }
}

const GoogleMapComponent: React.FC<{
  vehicles: Vehicle[];
  onVehicleSelect?: (vehicleId: string) => void;
  selectedVehicle?: string | null;
  statusFilter: string;
}> = ({ vehicles, onVehicleSelect, selectedVehicle, statusFilter }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<{ [key: string]: google.maps.Marker }>({});
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);

  // Mock coordinates for Indian cities (in production, you'd get these from GPS/API)
  const getMockCoordinates = (vehicleId: string, location: string | null) => {
    const cities = [
      { name: 'Mumbai', coords: { lat: 19.0760, lng: 72.8777 } },
      { name: 'Delhi', coords: { lat: 28.7041, lng: 77.1025 } },
      { name: 'Bangalore', coords: { lat: 12.9716, lng: 77.5946 } },
      { name: 'Chennai', coords: { lat: 13.0827, lng: 80.2707 } },
      { name: 'Kolkata', coords: { lat: 22.5726, lng: 88.3639 } },
      { name: 'Hyderabad', coords: { lat: 17.3850, lng: 78.4867 } },
      { name: 'Pune', coords: { lat: 18.5204, lng: 73.8567 } },
      { name: 'Ahmedabad', coords: { lat: 23.0225, lng: 72.5714 } },
      { name: 'Surat', coords: { lat: 21.1702, lng: 72.8311 } },
      { name: 'Jaipur', coords: { lat: 26.9124, lng: 75.7873 } }
    ];
    
    // Use vehicle ID hash to assign consistent coordinates
    const hash = vehicleId.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    const cityIndex = Math.abs(hash) % cities.length;
    const city = cities[cityIndex];
    
    // Add small random offset for more realistic positioning
    const offsetLng = (Math.random() - 0.5) * 0.1;
    const offsetLat = (Math.random() - 0.5) * 0.1;
    
    return {
      lat: city.coords.lat + offsetLat,
      lng: city.coords.lng + offsetLng
    };
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'in_transit': return '#3B82F6'; // blue
      case 'available': return '#10B981'; // green
      case 'maintenance': return '#EF4444'; // red
      case 'out_of_service': return '#6B7280'; // gray
      default: return '#6B7280';
    }
  };

  const createCustomIcon = (vehicle: Vehicle): google.maps.Symbol => {
    const color = getStatusColor(vehicle.status);
    const isSelected = selectedVehicle === vehicle.id;
    
    return {
      path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z',
      fillColor: color,
      fillOpacity: 1,
      strokeColor: isSelected ? '#1D4ED8' : '#FFFFFF',
      strokeWeight: isSelected ? 4 : 2,
      scale: isSelected ? 1.3 : 1,
      anchor: new google.maps.Point(12, 24)
    };
  };

  const createInfoWindowContent = (vehicle: Vehicle) => {
    return `
      <div style="padding: 12px; min-width: 200px; font-family: system-ui, -apple-system, sans-serif;">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
          <div style="width: 12px; height: 12px; border-radius: 50%; background-color: ${getStatusColor(vehicle.status)}"></div>
          <h3 style="margin: 0; font-weight: 600; font-size: 16px;">${vehicle.vehicle_id}</h3>
        </div>
        <div style="font-size: 14px; line-height: 1.4;">
          <p style="margin: 4px 0;"><strong>Driver:</strong> ${vehicle.driver ? `${vehicle.driver.first_name} ${vehicle.driver.last_name}` : 'Not assigned'}</p>
          <p style="margin: 4px 0;"><strong>Status:</strong> ${vehicle.status?.replace('_', ' ') || 'Unknown'}</p>
          <p style="margin: 4px 0;"><strong>Vehicle:</strong> ${vehicle.make && vehicle.model ? `${vehicle.make} ${vehicle.model}` : 'Not specified'}</p>
          <p style="margin: 4px 0;"><strong>Location:</strong> ${vehicle.current_location || 'Not set'}</p>
          ${vehicle.capacity_kg ? `<p style="margin: 4px 0;"><strong>Capacity:</strong> ${vehicle.capacity_kg} kg</p>` : ''}
        </div>
      </div>
    `;
  };

  const updateMarkers = useCallback(() => {
    if (!mapInstanceRef.current || !window.google) return;

    // Clear existing markers
    Object.values(markersRef.current).forEach(marker => marker.setMap(null));
    markersRef.current = {};

    // Filter vehicles based on status
    const filteredVehicles = vehicles.filter(vehicle => 
      statusFilter === 'all' || vehicle.status?.toLowerCase() === statusFilter
    );

    // Add new markers
    filteredVehicles.forEach(vehicle => {
      const position = getMockCoordinates(vehicle.vehicle_id, vehicle.current_location);
      const icon = createCustomIcon(vehicle);

      const marker = new google.maps.Marker({
        position,
        map: mapInstanceRef.current,
        icon,
        title: vehicle.vehicle_id,
        animation: selectedVehicle === vehicle.id ? google.maps.Animation.BOUNCE : undefined
      });

      marker.addListener('click', () => {
        onVehicleSelect?.(vehicle.id);
        
        if (infoWindowRef.current) {
          infoWindowRef.current.close();
        }
        
        infoWindowRef.current = new google.maps.InfoWindow({
          content: createInfoWindowContent(vehicle)
        });
        
        infoWindowRef.current.open(mapInstanceRef.current, marker);
      });

      markersRef.current[vehicle.id] = marker;

      // Show info window for selected vehicle
      if (selectedVehicle === vehicle.id) {
        if (infoWindowRef.current) {
          infoWindowRef.current.close();
        }
        
        infoWindowRef.current = new google.maps.InfoWindow({
          content: createInfoWindowContent(vehicle)
        });
        
        infoWindowRef.current.open(mapInstanceRef.current, marker);
      }
    });
  }, [vehicles, statusFilter, selectedVehicle, onVehicleSelect]);

  useEffect(() => {
    if (!mapRef.current || !window.google) return;

    // Initialize Google Map
    mapInstanceRef.current = new google.maps.Map(mapRef.current, {
      center: { lat: 20.5937, lng: 77.1025 }, // Center of India
      zoom: 5,
      mapTypeControl: true,
      streetViewControl: true,
      fullscreenControl: true,
      zoomControl: true,
      styles: [
        {
          featureType: 'poi',
          elementType: 'labels',
          stylers: [{ visibility: 'off' }]
        }
      ]
    });

    updateMarkers();

    return () => {
      if (infoWindowRef.current) {
        infoWindowRef.current.close();
      }
    };
  }, [updateMarkers]);

  useEffect(() => {
    updateMarkers();
  }, [updateMarkers]);

  return <div ref={mapRef} className="w-full h-full" />;
};

export const FleetMapView: React.FC<FleetMapViewProps> = ({
  vehicles,
  onVehicleSelect,
  selectedVehicle
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    // Simulate refresh delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    setRefreshing(false);
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  return (
    <Card className={`shadow-sm border-gray-100 ${isFullscreen ? 'fixed inset-4 z-50 bg-white' : ''}`}>
      <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100 border-b border-blue-100">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <MapPin className="w-5 h-5 text-blue-600" />
            </div>
            <span>Fleet Live Map</span>
            <Badge variant="outline" className="text-xs border-blue-200 text-blue-700">
              {vehicles.length} vehicles
            </Badge>
          </CardTitle>
          
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1 border border-gray-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="in_transit">In Transit</option>
              <option value="available">Available</option>
              <option value="maintenance">Maintenance</option>
              <option value="out_of_service">Out of Service</option>
            </select>
            
            <Button
              size="sm"
              variant="outline"
              onClick={handleRefresh}
              disabled={refreshing}
              className="border-blue-200 text-blue-700 hover:bg-blue-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>
            
            <Button
              size="sm"
              variant="outline"
              onClick={toggleFullscreen}
              className="border-blue-200 text-blue-700 hover:bg-blue-50"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        {/* Map Legend */}
        <div className="p-4 bg-gray-50 border-b border-gray-100">
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="font-medium text-gray-700">Status:</span>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span>In Transit</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span>Available</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <span>Maintenance</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-gray-500"></div>
              <span>Out of Service</span>
            </div>
          </div>
        </div>
        
        {/* Map Container */}
        <div className={`w-full ${isFullscreen ? 'h-[calc(100vh-200px)]' : 'h-[500px]'} bg-gray-100 relative`}>
          <GoogleMapComponent
            vehicles={vehicles}
            onVehicleSelect={onVehicleSelect}
            selectedVehicle={selectedVehicle}
            statusFilter={statusFilter}
          />
          
          {vehicles.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-50 bg-opacity-90">
              <div className="text-center">
                <Truck className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Vehicles to Display</h3>
                <p className="text-gray-600">Add vehicles to your fleet to see them on the map.</p>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
