import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RouteRequest {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  waypoints?: Array<{ lat: number; lng: number }>;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { origin, destination, waypoints }: RouteRequest = await req.json();

    // Validate input
    if (!origin?.lat || !origin?.lng || !destination?.lat || !destination?.lng) {
      throw new Error('Origin and destination with valid lat/lng are required');
    }

    const apiKey = Deno.env.get('GOOGLE_MAPS_API_KEY');
    if (!apiKey) {
      throw new Error('Google Maps API key not configured');
    }

    // Build waypoints if provided
    const waypointsParam = waypoints?.length 
      ? waypoints.map(wp => `${wp.lat},${wp.lng}`).join('|')
      : '';

    // Call Google Maps Directions API
    const url = new URL('https://maps.googleapis.com/maps/api/directions/json');
    url.searchParams.append('origin', `${origin.lat},${origin.lng}`);
    url.searchParams.append('destination', `${destination.lat},${destination.lng}`);
    if (waypointsParam) {
      url.searchParams.append('waypoints', waypointsParam);
    }
    url.searchParams.append('key', apiKey);
    url.searchParams.append('mode', 'driving');
    url.searchParams.append('units', 'metric');
    // Bias results to India and allow alternatives
    url.searchParams.append('region', 'in');
    url.searchParams.append('alternatives', 'true');

    // Fetch directions with fallback to nearest roads if needed
    let directionsData: any;
    {
      const response = await fetch(url.toString());
      directionsData = await response.json();

      // If no route found, try snapping endpoints to nearest roads and retry
      if (directionsData.status === 'ZERO_RESULTS') {
        // Snap each endpoint individually to handle cases where one point is off-road
        const snapPoint = async (lat: number, lng: number) => {
          const snapUrl = new URL('https://roads.googleapis.com/v1/nearestRoads');
          snapUrl.searchParams.append('points', `${lat},${lng}`);
          snapUrl.searchParams.append('key', apiKey);
          const sRes = await fetch(snapUrl.toString());
          const sData = await sRes.json();
          const loc = sData?.snappedPoints?.[0]?.location;
          return loc ? { lat: loc.latitude, lng: loc.longitude } : null;
        };

        const snappedOrigin = await snapPoint(origin.lat, origin.lng);
        const snappedDestination = await snapPoint(destination.lat, destination.lng);

        if (!snappedOrigin || !snappedDestination) {
          const which = !snappedOrigin && !snappedDestination
            ? 'origin and destination'
            : !snappedOrigin
              ? 'origin'
              : 'destination';
          throw new Error(`No drivable roads found near ${which} coordinates. Please adjust the coordinates closer to a road or city center.`);
        }

        const retry = new URL('https://maps.googleapis.com/maps/api/directions/json');
        retry.searchParams.append('origin', `${snappedOrigin.lat},${snappedOrigin.lng}`);
        retry.searchParams.append('destination', `${snappedDestination.lat},${snappedDestination.lng}`);
        if (waypointsParam) retry.searchParams.append('waypoints', waypointsParam);
        retry.searchParams.append('key', apiKey);
        retry.searchParams.append('mode', 'driving');
        retry.searchParams.append('units', 'metric');
        retry.searchParams.append('region', 'in');
        retry.searchParams.append('alternatives', 'true');

        const retryResp = await fetch(retry.toString());
        const retryData = await retryResp.json();
        if (retryData.status === 'OK') {
          directionsData = retryData;
        } else {
          throw new Error(`No route found between the nearest roads (status: ${retryData.status}). The points may be off-shore or in restricted areas.`);
        }
      }

      if (directionsData.status !== 'OK') {
        throw new Error(`Google Maps API error: ${directionsData.status} - ${directionsData.error_message || 'Unknown error'}`);
      }
    }

    // Extract route information
    const route = directionsData.routes[0];
    const leg = route.legs[0];

    // Convert to GeoJSON format
    const geojson = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: decodePolyline(route.overview_polyline.points),
          },
          properties: {
            distance: leg.distance.value, // meters
            duration: leg.duration.value, // seconds
            distance_text: leg.distance.text,
            duration_text: leg.duration.text,
            start_address: leg.start_address,
            end_address: leg.end_address,
            steps: leg.steps.map((step: any) => ({
              distance: step.distance.text,
              duration: step.duration.text,
              instruction: step.html_instructions.replace(/<[^>]*>/g, ''),
            })),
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
    console.error('Error computing route:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});

// Decode Google Maps polyline to coordinates array
function decodePolyline(encoded: string): number[][] {
  const points: number[][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte: number;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push([lng / 1e5, lat / 1e5]); // [lng, lat] for GeoJSON
  }

  return points;
}
