/// <reference types="@types/google.maps" />
import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Activity, MapPin, Loader2, Upload } from 'lucide-react';
import { useRouteTracking } from '@/hooks/useRouteTracking';

import { toast } from 'sonner';

const MapComponent: React.FC<{
  gpsPoints: Array<{ lat: number; lng: number; timestamp?: string }>;
  snappedRoute: any;
}> = ({ gpsPoints, snappedRoute }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<google.maps.Map | null>(null);
  const gpsPolyline = useRef<google.maps.Polyline | null>(null);
  const snappedPolyline = useRef<google.maps.Polyline | null>(null);
  const markers = useRef<google.maps.Marker[]>([]);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    // Initialize map
    mapInstance.current = new google.maps.Map(mapRef.current, {
      center: { lat: 20.5937, lng: 78.9629 },
      zoom: 5,
      mapTypeControl: true,
      streetViewControl: false,
    });
  }, []);

  useEffect(() => {
    if (!mapInstance.current) return;

    // Clear existing polylines and markers
    if (gpsPolyline.current) {
      gpsPolyline.current.setMap(null);
    }
    if (snappedPolyline.current) {
      snappedPolyline.current.setMap(null);
    }
    markers.current.forEach(marker => marker.setMap(null));
    markers.current = [];

    if (gpsPoints.length === 0) return;

    // Draw original GPS points
    const path = gpsPoints.map(point => ({ lat: point.lat, lng: point.lng }));
    
    gpsPolyline.current = new google.maps.Polyline({
      path,
      geodesic: true,
      strokeColor: '#94a3b8',
      strokeOpacity: 0.5,
      strokeWeight: 2,
      map: mapInstance.current,
    });

    // Add markers for GPS points
    gpsPoints.forEach((point, index) => {
      const marker = new google.maps.Marker({
        position: { lat: point.lat, lng: point.lng },
        map: mapInstance.current!,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 4,
          fillColor: index === 0 ? '#10b981' : index === gpsPoints.length - 1 ? '#ef4444' : '#94a3b8',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 1,
        },
        title: point.timestamp || `Point ${index + 1}`,
      });
      markers.current.push(marker);
    });

    // Draw snapped route if available
    if (snappedRoute?.features?.[0]?.geometry?.coordinates) {
      const snappedPath = snappedRoute.features[0].geometry.coordinates.map(
        (coord: number[]) => ({
          lat: coord[1],
          lng: coord[0],
        })
      );

      snappedPolyline.current = new google.maps.Polyline({
        path: snappedPath,
        geodesic: true,
        strokeColor: '#3b82f6',
        strokeOpacity: 0.8,
        strokeWeight: 4,
        map: mapInstance.current,
      });
    }

    // Fit bounds to show all points
    const bounds = new google.maps.LatLngBounds();
    path.forEach(point => bounds.extend(point));
    mapInstance.current.fitBounds(bounds);
  }, [gpsPoints, snappedRoute]);

  return <div ref={mapRef} className="w-full h-full rounded-lg" />;
};

export const TripTrackingPanel: React.FC = () => {
  const [gpsPoints, setGpsPoints] = useState<Array<{ lat: number; lng: number; timestamp?: string }>>([]);
  const [snappedRoute, setSnappedRoute] = useState<any>(null);
  const { loading, snapToRoads } = useRouteTracking();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const lines = text.split('\n');
        const points: Array<{ lat: number; lng: number; timestamp?: string }> = [];

        // Parse CSV format: timestamp,lat,lng
        lines.forEach((line, index) => {
          if (index === 0 || !line.trim()) return; // Skip header
          const [timestamp, lat, lng] = line.split(',');
          const latitude = parseFloat(lat);
          const longitude = parseFloat(lng);
          
          if (!isNaN(latitude) && !isNaN(longitude)) {
            points.push({ lat: latitude, lng: longitude, timestamp: timestamp?.trim() });
          }
        });

        if (points.length < 2) {
          toast.error('At least 2 GPS points are required');
          return;
        }

        setGpsPoints(points);
        setSnappedRoute(null);
        toast.success(`Loaded ${points.length} GPS points`);
      } catch (error) {
        console.error('Error parsing GPS file:', error);
        toast.error('Failed to parse GPS file');
      }
    };
    reader.readAsText(file);
  };

  const handleSnapToRoads = async () => {
    if (gpsPoints.length < 2) {
      toast.error('At least 2 GPS points are required');
      return;
    }

    try {
      const result = await snapToRoads(gpsPoints);
      setSnappedRoute(result);
      toast.success('Successfully snapped GPS points to roads');
    } catch (error) {
      console.error('Error snapping to roads:', error);
    }
  };

  const handleClear = () => {
    setGpsPoints([]);
    setSnappedRoute(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 md:gap-6">
      {/* Left Panel - Controls */}
      <div className="xl:col-span-4 space-y-4">
        <Card className="border-2">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className="p-1.5 rounded-md bg-primary/10">
                <Activity className="h-4 w-4 text-primary" />
              </div>
              GPS Data Upload
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground leading-relaxed">
                Upload GPS tracking data to reconstruct the actual route traveled and snap it to roads.
              </p>
              
              <div className="space-y-3 p-4 rounded-lg bg-muted/50 border">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  variant="outline"
                  className="w-full h-11 border-dashed border-2"
                >
                  <Upload className="mr-2 h-4 w-4" />
                  Choose GPS File
                </Button>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    CSV Format Required
                  </p>
                  <p className="text-xs text-muted-foreground">
                    timestamp, latitude, longitude
                  </p>
                </div>
              </div>

              {gpsPoints.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-primary/10 border border-primary/20">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium">GPS Points Loaded</span>
                    </div>
                    <Badge variant="secondary" className="font-semibold">
                      {gpsPoints.length}
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    <Button
                      onClick={handleSnapToRoads}
                      disabled={loading}
                      className="w-full h-10"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Snapping to Roads...
                        </>
                      ) : (
                        <>
                          <Activity className="mr-2 h-4 w-4" />
                          Snap to Roads
                        </>
                      )}
                    </Button>

                    <Button 
                      onClick={handleClear} 
                      variant="outline" 
                      className="w-full h-10"
                    >
                      Clear Data
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Route Analysis Card */}
        {snappedRoute?.features?.[0]?.properties && (
          <Card className="border-2 border-primary/20 bg-primary/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                Route Analysis
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1 p-3 rounded-lg bg-background/80 border">
                  <p className="text-xs font-medium text-muted-foreground">Original</p>
                  <p className="text-2xl font-semibold">
                    {snappedRoute.features[0].properties.originalPoints}
                  </p>
                  <p className="text-xs text-muted-foreground">points</p>
                </div>
                <div className="space-y-1 p-3 rounded-lg bg-background/80 border">
                  <p className="text-xs font-medium text-muted-foreground">Snapped</p>
                  <p className="text-2xl font-semibold">
                    {snappedRoute.features[0].properties.snappedPoints}
                  </p>
                  <p className="text-xs text-muted-foreground">points</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Legend Card */}
        <Card className="border-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Map Legend</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-sm" />
              <span className="text-sm">Start Point</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-rose-500 shadow-sm" />
              <span className="text-sm">End Point</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-0.5 bg-slate-400 rounded" />
              <span className="text-sm">GPS Path</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-1 bg-blue-600 rounded" />
              <span className="text-sm">Snapped Route</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right Panel - Map */}
      <Card className="xl:col-span-8 border-2">
        <CardContent className="p-0 h-[500px] md:h-[600px] lg:h-[700px] overflow-hidden rounded-lg">
          <MapComponent gpsPoints={gpsPoints} snappedRoute={snappedRoute} />
        </CardContent>
      </Card>
    </div>
  );
};
