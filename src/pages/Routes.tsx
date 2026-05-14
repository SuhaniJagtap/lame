import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RoutePlanningPanel } from '@/components/RoutePlanningPanel';
import { TripTrackingPanel } from '@/components/TripTrackingPanel';
import { Navigation, Activity, MapPin } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const Routes = () => {
  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Route Planning & Trip Tracking</h1>
          <p className="text-gray-600 mt-2">Plan optimal routes, compute ETAs, and track GPS history</p>
        </div>
      </div>

      {/* Tabs Section */}
      <Card>
        <CardContent className="p-6">
          <Tabs defaultValue="planning" className="w-full">
            <TabsList className="grid w-full max-w-md grid-cols-2 h-11">
              <TabsTrigger value="planning" className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Navigation className="h-4 w-4" />
                <span className="hidden sm:inline">Route Planning</span>
                <span className="sm:hidden">Planning</span>
              </TabsTrigger>
              <TabsTrigger value="tracking" className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Activity className="h-4 w-4" />
                <span className="hidden sm:inline">Trip Tracking</span>
                <span className="sm:hidden">Tracking</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="planning" className="mt-6">
              <RoutePlanningPanel />
            </TabsContent>

            <TabsContent value="tracking" className="mt-6">
              <TripTrackingPanel />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default Routes;
