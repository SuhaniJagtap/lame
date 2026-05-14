import React from 'react';
import { MaintenanceDashboardWidget } from './MaintenanceDashboardWidget';

// This component shows how the maintenance widget should be integrated into DashboardOverview
export const DashboardMaintenanceSection = () => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mb-6">
      {/* This maintenance widget should be added to the DashboardOverview component */}
      <div className="xl:col-span-1">
        <MaintenanceDashboardWidget />
      </div>
      
      {/* Other dashboard widgets would go here */}
      <div className="xl:col-span-2">
        {/* Fleet status, alerts, etc. */}
      </div>
    </div>
  );
};
