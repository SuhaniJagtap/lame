import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface RoutePoint {
  lat: number;
  lng: number;
}

interface RouteResult {
  type: string;
  features: Array<{
    type: string;
    geometry: {
      type: string;
      coordinates: number[][];
    };
    properties: {
      distance: number;
      duration: number;
      distance_text: string;
      duration_text: string;
      start_address: string;
      end_address: string;
      steps: Array<{
        distance: string;
        duration: string;
        instruction: string;
      }>;
    };
  }>;
}

export const useRouteTracking = () => {
  const [loading, setLoading] = useState(false);
  const [routeData, setRouteData] = useState<RouteResult | null>(null);

  const computeRoute = async (
    origin: RoutePoint,
    destination: RoutePoint,
    waypoints?: RoutePoint[]
  ) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('compute-route', {
        body: { origin, destination, waypoints },
      });

      if (error) throw error;

      setRouteData(data);
      return data;
    } catch (error: unknown) {
      console.error('Error computing route:', error);
      let message = 'Failed to compute route';
      try {
        const e = error as { context?: { body?: unknown }; cause?: { context?: { body?: unknown } }; message?: string };
        const body = e?.context?.body ?? e?.cause?.context?.body;
        if (typeof body === 'string') {
          const parsed = JSON.parse(body) as { error?: string };
          if (parsed?.error) message = parsed.error;
        } else if (body && typeof body === 'object' && 'error' in body && typeof (body as { error?: unknown }).error === 'string') {
          message = (body as { error: string }).error;
        } else if (e?.message) {
          message = e.message;
        }
      } catch {
        // ignore JSON parse errors
      }
      toast.error(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const snapToRoads = async (path: RoutePoint[], interpolate = true) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('snap-to-roads', {
        body: { path, interpolate },
      });

      if (error) throw error;

      return data;
    } catch (error) {
      console.error('Error snapping to roads:', error);
      toast.error('Failed to snap GPS points to roads');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const clearRoute = () => {
    setRouteData(null);
  };

  return {
    loading,
    routeData,
    computeRoute,
    snapToRoads,
    clearRoute,
  };
};
