import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SnapToRoadsRequest {
  path: Array<{ lat: number; lng: number }>;
  interpolate?: boolean;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { path, interpolate = true }: SnapToRoadsRequest = await req.json();

    // Validate input
    if (!path || !Array.isArray(path) || path.length < 2) {
      throw new Error('Path array with at least 2 points is required');
    }

    if (path.length > 100) {
      throw new Error('Maximum 100 points allowed per request');
    }

    const apiKey = Deno.env.get('GOOGLE_MAPS_API_KEY');
    if (!apiKey) {
      throw new Error('Google Maps API key not configured');
    }

    // Format path for Roads API
    const pathString = path.map(p => `${p.lat},${p.lng}`).join('|');

    // Call Google Roads API
    const url = new URL('https://roads.googleapis.com/v1/snapToRoads');
    url.searchParams.append('path', pathString);
    url.searchParams.append('interpolate', interpolate.toString());
    url.searchParams.append('key', apiKey);

    const response = await fetch(url.toString());
    const data = await response.json();

    if (data.error) {
      throw new Error(`Google Roads API error: ${data.error.message}`);
    }

    // Convert to GeoJSON format
    const snappedPoints = data.snappedPoints || [];
    const coordinates = snappedPoints.map((point: any) => [
      point.location.longitude,
      point.location.latitude,
    ]);

    const geojson = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates,
          },
          properties: {
            originalPoints: path.length,
            snappedPoints: snappedPoints.length,
            placeIds: snappedPoints.map((p: any) => p.placeId).filter(Boolean),
          },
        },
      ],
    };

    return new Response(
      JSON.stringify(geojson),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error snapping to roads:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
