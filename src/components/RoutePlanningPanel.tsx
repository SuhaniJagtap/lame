/// <reference types="@types/google.maps" />
import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Navigation, MapPin, Clock, Ruler, Loader2 } from 'lucide-react';
import { useRouteTracking } from '@/hooks/useRouteTracking';
import { toast } from 'sonner';

interface RoutePlanningPanelProps {
  onClose?: () => void;
}

const MapComponent: React.FC<{
  routeData: any;
  origin: { lat: number; lng: number } | null;
  destination: { lat: number; lng: number } | null;
}> = ({ routeData, origin, destination }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<google.maps.Map | null>(null);
  const routePolyline = useRef<google.maps.Polyline | null>(null);
  const originMarker = useRef<google.maps.Marker | null>(null);
  const destinationMarker = useRef<google.maps.Marker | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    // Initialize map
    mapInstance.current = new google.maps.Map(mapRef.current, {
      center: { lat: 20.5937, lng: 78.9629 }, // Center of India
      zoom: 5,
      mapTypeControl: true,
      streetViewControl: false,
    });
  }, []);

  useEffect(() => {
    if (!mapInstance.current) return;

    // Clear existing markers and polylines
    if (routePolyline.current) {
      routePolyline.current.setMap(null);
    }
    if (originMarker.current) {
      originMarker.current.setMap(null);
    }
    if (destinationMarker.current) {
      destinationMarker.current.setMap(null);
    }

    // Add origin marker
    if (origin) {
      originMarker.current = new google.maps.Marker({
        position: origin,
        map: mapInstance.current,
        title: 'Origin',
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#10b981',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
      });
    }

    // Add destination marker
    if (destination) {
      destinationMarker.current = new google.maps.Marker({
        position: destination,
        map: mapInstance.current,
        title: 'Destination',
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#ef4444',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
      });
    }

    // Draw route if available
    if (routeData?.features?.[0]?.geometry?.coordinates) {
      const path = routeData.features[0].geometry.coordinates.map(
        (coord: number[]) => ({
          lat: coord[1],
          lng: coord[0],
        })
      );

      routePolyline.current = new google.maps.Polyline({
        path,
        geodesic: true,
        strokeColor: '#3b82f6',
        strokeOpacity: 0.8,
        strokeWeight: 4,
        map: mapInstance.current,
      });

      // Fit bounds to show entire route
      const bounds = new google.maps.LatLngBounds();
      path.forEach((point: { lat: number; lng: number }) => bounds.extend(point));
      mapInstance.current.fitBounds(bounds);
    } else if (origin && destination) {
      // Fit bounds to show origin and destination
      const bounds = new google.maps.LatLngBounds();
      bounds.extend(origin);
      bounds.extend(destination);
      mapInstance.current.fitBounds(bounds);
    }
  }, [routeData, origin, destination]);

  return <div ref={mapRef} className="w-full h-full rounded-lg" />;
};

export const RoutePlanningPanel: React.FC<RoutePlanningPanelProps> = ({ onClose }) => {
  const [originLat, setOriginLat] = useState('');
  const [originLng, setOriginLng] = useState('');
  const [destLat, setDestLat] = useState('');
  const [destLng, setDestLng] = useState('');
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const [destination, setDestination] = useState<{ lat: number; lng: number } | null>(null);

  const { loading, routeData, computeRoute, clearRoute } = useRouteTracking();

  const handleComputeRoute = async () => {
    const originCoords = {
      lat: parseFloat(originLat),
      lng: parseFloat(originLng),
    };
    const destCoords = {
      lat: parseFloat(destLat),
      lng: parseFloat(destLng),
    };

    if (isNaN(originCoords.lat) || isNaN(originCoords.lng) || 
        isNaN(destCoords.lat) || isNaN(destCoords.lng)) {
      toast.error('Please enter valid latitude and longitude');
      return;
    }

    setOrigin(originCoords);
    setDestination(destCoords);
    await computeRoute(originCoords, destCoords);
  };

  const handleClear = () => {
    clearRoute();
    setOriginLat('');
    setOriginLng('');
    setDestLat('');
    setDestLng('');
    setOrigin(null);
    setDestination(null);
  };

  const routeProperties = routeData?.features?.[0]?.properties;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 md:gap-6">
      {/* Left Panel - Controls */}
      <div className="xl:col-span-4 space-y-4">
        <Card className="border-2">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className="p-1.5 rounded-md bg-primary/10">
                <Navigation className="h-4 w-4 text-primary" />
              </div>
              Route Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Origin Input */}
            <div className="space-y-3">
              <Label className="flex items-center gap-2 text-sm font-semibold">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                Origin Location
              </Label>
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Latitude</Label>
                    <Input
                      type="number"
                      placeholder="e.g., 28.6139"
                      value={originLat}
                      onChange={(e) => setOriginLat(e.target.value)}
                      step="0.000001"
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Longitude</Label>
                    <Input
                      type="number"
                      placeholder="e.g., 77.2090"
                      value={originLng}
                      onChange={(e) => setOriginLng(e.target.value)}
                      step="0.000001"
                      className="h-9"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Destination Input */}
            <div className="space-y-3">
              <Label className="flex items-center gap-2 text-sm font-semibold">
                <div className="w-2 h-2 rounded-full bg-rose-500" />
                Destination Location
              </Label>
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Latitude</Label>
                    <Input
                      type="number"
                      placeholder="e.g., 19.0760"
                      value={destLat}
                      onChange={(e) => setDestLat(e.target.value)}
                      step="0.000001"
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Longitude</Label>
                    <Input
                      type="number"
                      placeholder="e.g., 72.8777"
                      value={destLng}
                      onChange={(e) => setDestLng(e.target.value)}
                      step="0.000001"
                      className="h-9"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 space-y-2">
              <Button
                onClick={handleComputeRoute}
                disabled={loading || !originLat || !originLng || !destLat || !destLng}
                className="w-full h-10"
                size="default"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Computing Route...
                  </>
                ) : (
                  <>
                    <Navigation className="mr-2 h-4 w-4" />
                    Compute Route
                  </>
                )}
              </Button>
              <Button 
                onClick={handleClear} 
                variant="outline" 
                className="w-full h-10"
                disabled={!originLat && !originLng && !destLat && !destLng}
              >
                Clear All
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Route Information Card */}
        {routeProperties && (
          <Card className="border-2 border-primary/20 bg-primary/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                Route Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1 p-3 rounded-lg bg-background/80 border">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Ruler className="h-3.5 w-3.5" />
                    <span className="text-xs font-medium">Distance</span>
                  </div>
                  <p className="text-lg font-semibold">{routeProperties.distance_text}</p>
                </div>

                <div className="space-y-1 p-3 rounded-lg bg-background/80 border">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    <span className="text-xs font-medium">Duration</span>
                  </div>
                  <p className="text-lg font-semibold">{routeProperties.duration_text}</p>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="text-xs font-medium text-muted-foreground">From</span>
                  </div>
                  <p className="text-sm pl-4">{routeProperties.start_address}</p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-rose-500" />
                    <span className="text-xs font-medium text-muted-foreground">To</span>
                  </div>
                  <p className="text-sm pl-4">{routeProperties.end_address}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Right Panel - Map */}
      <Card className="xl:col-span-8 border-2">
        <CardContent className="p-0 h-[500px] md:h-[600px] lg:h-[700px] overflow-hidden rounded-lg">
          <MapComponent routeData={routeData} origin={origin} destination={destination} />
        </CardContent>
      </Card>
    </div>
  );
};
