
import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { MapPin, Navigation, Truck, AlertTriangle } from 'lucide-react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

interface Vehicle {
  id: string;
  driver: string;
  status: string;
  currentLocation: string;
  destination: string;
  cargo: string;
}

interface RouteAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicles: Vehicle[];
  onAssignRoute: (vehicleId: string, routeData: any) => void;
}

export const RouteAssignmentModal: React.FC<RouteAssignmentModalProps> = ({
  isOpen,
  onClose,
  vehicles,
  onAssignRoute
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<string>('');
  const [startLocation, setStartLocation] = useState('');
  const [endLocation, setEndLocation] = useState('');
  const [routeName, setRouteName] = useState('');
  const [mapboxToken, setMapboxToken] = useState('');
  const [showTokenInput, setShowTokenInput] = useState(true);

  useEffect(() => {
    if (!isOpen || !mapboxToken || !mapContainer.current) return;

    // Set Mapbox access token
    mapboxgl.accessToken = mapboxToken;

    // Initialize map
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [72.8777, 19.0760], // Mumbai coordinates
      zoom: 10
    });

    // Add navigation controls
    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

    // Add click handler to set waypoints
    map.current.on('click', (e) => {
      const { lng, lat } = e.lngLat;
      
      // Add marker at clicked location
      new mapboxgl.Marker({ color: '#3B82F6' })
        .setLngLat([lng, lat])
        .addTo(map.current!);

      // Set location based on current state
      if (!startLocation) {
        setStartLocation(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      } else if (!endLocation) {
        setEndLocation(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
        
        // Draw route line between start and end
        if (map.current?.getSource('route')) {
          map.current.removeLayer('route');
          map.current.removeSource('route');
        }

        map.current?.addSource('route', {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: [
                startLocation.split(',').reverse().map(Number),
                [lng, lat]
              ]
            }
          }
        });

        map.current?.addLayer({
          id: 'route',
          type: 'line',
          source: 'route',
          layout: {
            'line-join': 'round',
            'line-cap': 'round'
          },
          paint: {
            'line-color': '#3B82F6',
            'line-width': 4
          }
        });
      }
    });

    return () => {
      if (map.current) {
        map.current.remove();
      }
    };
  }, [isOpen, mapboxToken, startLocation]);

  const handleAssignRoute = () => {
    if (!selectedVehicle || !startLocation || !endLocation || !routeName) {
      alert('Please fill in all fields and select waypoints on the map');
      return;
    }

    const routeData = {
      vehicleId: selectedVehicle,
      routeName,
      startLocation,
      endLocation,
      assignedAt: new Date().toISOString()
    };

    onAssignRoute(selectedVehicle, routeData);
    onClose();
    
    // Reset form
    setSelectedVehicle('');
    setStartLocation('');
    setEndLocation('');
    setRouteName('');
  };

  const clearRoute = () => {
    setStartLocation('');
    setEndLocation('');
    setRouteName('');
    
    if (map.current?.getSource('route')) {
      map.current.removeLayer('route');
      map.current.removeSource('route');
    }

    // Remove all markers
    const markers = document.querySelectorAll('.mapboxgl-marker');
    markers.forEach(marker => marker.remove());
  };

  const handleTokenSubmit = () => {
    if (mapboxToken.trim()) {
      setShowTokenInput(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Navigation className="w-5 h-5" />
            <span>Assign Route to Vehicle</span>
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col space-y-4">
          {showTokenInput ? (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-blue-600 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-medium text-blue-900">Mapbox Token Required</h4>
                  <p className="text-sm text-blue-700 mt-1">
                    Please enter your Mapbox public token to enable the interactive map. 
                    You can get one from <a href="https://mapbox.com/" target="_blank" rel="noopener noreferrer" className="underline">mapbox.com</a>
                  </p>
                  <div className="flex space-x-2 mt-3">
                    <Input
                      placeholder="Enter your Mapbox public token"
                      value={mapboxToken}
                      onChange={(e) => setMapboxToken(e.target.value)}
                      className="flex-1"
                    />
                    <Button onClick={handleTokenSubmit} disabled={!mapboxToken.trim()}>
                      Load Map
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Route Assignment Form */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="vehicle">Select Vehicle</Label>
                    <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a vehicle..." />
                      </SelectTrigger>
                      <SelectContent>
                        {vehicles.filter(vehicle => vehicle.status === 'Available').map((vehicle) => (
                          <SelectItem key={vehicle.id} value={vehicle.id}>
                            <div className="flex items-center space-x-2">
                              <Truck className="w-4 h-4" />
                              <span>{vehicle.id} - {vehicle.driver}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="routeName">Route Name</Label>
                    <Input
                      id="routeName"
                      placeholder="e.g., Route-Mumbai-Pune"
                      value={routeName}
                      onChange={(e) => setRouteName(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Start Location</Label>
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-4 h-4 text-green-600" />
                      <Input
                        placeholder="Click on map to set start point"
                        value={startLocation}
                        readOnly
                        className="bg-gray-50"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>End Location</Label>
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-4 h-4 text-red-600" />
                      <Input
                        placeholder="Click on map to set end point"
                        value={endLocation}
                        readOnly
                        className="bg-gray-50"
                      />
                    </div>
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <p className="text-sm text-yellow-800">
                      <strong>Instructions:</strong> Click on the map to set start point (green), then click again to set end point (red). 
                      The route will be drawn automatically.
                    </p>
                  </div>

                  <div className="flex space-x-3">
                    <Button onClick={clearRoute} variant="outline" className="flex-1">
                      Clear Route
                    </Button>
                    <Button onClick={handleAssignRoute} className="flex-1">
                      Assign Route
                    </Button>
                  </div>

                  {selectedVehicle && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <h4 className="font-medium text-blue-900 mb-2">Selected Vehicle</h4>
                      {(() => {
                        const vehicle = vehicles.find(v => v.id === selectedVehicle);
                        if (!vehicle) return null;
                        return (
                          <div className="space-y-1 text-sm">
                            <div><strong>ID:</strong> {vehicle.id}</div>
                            <div><strong>Driver:</strong> {vehicle.driver}</div>
                            <div><strong>Status:</strong> <Badge className="ml-1 bg-green-100 text-green-800">{vehicle.status}</Badge></div>
                            <div><strong>Current Location:</strong> {vehicle.currentLocation}</div>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>

                {/* Map Container */}
                <div className="space-y-2">
                  <Label>Interactive Route Map</Label>
                  <div 
                    ref={mapContainer}
                    className="w-full h-96 border border-gray-300 rounded-lg"
                    style={{ minHeight: '400px' }}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
