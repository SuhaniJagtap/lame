
import React, { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MapPin, AlertTriangle } from 'lucide-react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

interface Vehicle {
  id: string;
  driver: string;
  currentLocation: string;
  destination: string;
  status: string;
}

interface VehicleMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle;
}

export const VehicleMapModal: React.FC<VehicleMapModalProps> = ({
  isOpen,
  onClose,
  vehicle
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapboxToken, setMapboxToken] = useState('');
  const [showTokenInput, setShowTokenInput] = useState(true);

  useEffect(() => {
    if (!isOpen || !mapboxToken || !mapContainer.current) return;

    mapboxgl.accessToken = mapboxToken;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [72.8777, 19.0760], // Default to Mumbai coordinates
      zoom: 10
    });

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

    // Add marker for vehicle location
    new mapboxgl.Marker({ color: '#3B82F6' })
      .setLngLat([72.8777, 19.0760])
      .setPopup(new mapboxgl.Popup().setHTML(`
        <div class="p-2">
          <h3 class="font-semibold">${vehicle.id}</h3>
          <p class="text-sm text-gray-600">Driver: ${vehicle.driver}</p>
          <p class="text-sm text-gray-600">Status: ${vehicle.status}</p>
        </div>
      `))
      .addTo(map.current);

    return () => {
      if (map.current) {
        map.current.remove();
      }
    };
  }, [isOpen, mapboxToken, vehicle]);

  const handleTokenSubmit = () => {
    if (mapboxToken.trim()) {
      setShowTokenInput(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <MapPin className="w-5 h-5" />
            <span>Vehicle Location - {vehicle.id}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {showTokenInput ? (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-blue-600 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-medium text-blue-900">Mapbox Token Required</h4>
                  <p className="text-sm text-blue-700 mt-1">
                    Please enter your Mapbox public token to view the vehicle location.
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
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-2">Vehicle Information</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><strong>Vehicle ID:</strong> {vehicle.id}</div>
                  <div><strong>Driver:</strong> {vehicle.driver}</div>
                  <div><strong>Status:</strong> {vehicle.status}</div>
                  <div><strong>Current Location:</strong> {vehicle.currentLocation}</div>
                </div>
              </div>
              
              <div 
                ref={mapContainer}
                className="w-full h-96 border border-gray-300 rounded-lg"
                style={{ minHeight: '400px' }}
              />
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
