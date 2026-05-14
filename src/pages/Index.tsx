
import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AppSidebar } from '@/components/AppSidebar';
import { Header } from '@/components/Header';
import { DashboardOverview } from '@/components/DashboardOverview';
import { FleetManagement } from '@/components/FleetManagement';
import ComplianceHub from '@/components/ComplianceHub';
import { MISDashboard } from '@/components/MISDashboard';
import { CRMModule } from '@/components/CRMModule';
import { InventoryModule } from '@/components/InventoryModule';
import UserManagement from '@/components/UserManagement';
import { BillingModule } from '@/components/BillingModule';
import { DriversManagement } from '@/components/DriversManagement';
import { IssuesManagement } from '@/components/IssuesManagement';
import Settings from './Settings';
import { MaintenanceProvider } from '@/contexts/MaintenanceContext';
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";

const Index = () => {
  const location = useLocation();

  const renderActiveModule = () => {
    const path = location.pathname;
    
    switch (path) {
      case '/dashboard':
        return <DashboardOverview />;
      case '/fleet':
        return <FleetManagement />;
      case '/drivers':
        return <DriversManagement />;
      case '/issues':
        return <IssuesManagement />;
      case '/compliance':
        return <ComplianceHub />;
      case '/analytics':
        return <MISDashboard />;
      case '/crm':
        return <CRMModule />;
      case '/inventory':
        return <InventoryModule />;
      case '/users':
        return <UserManagement />;
      case '/billing':
        return <BillingModule />;
      case '/settings':
        return <Settings />;
      case '/':
      default:
        return <DashboardOverview />;
    }
  };

  return (
    <MaintenanceProvider>
      <SidebarProvider>
        <div className="flex min-h-screen w-full bg-gray-50">
          <AppSidebar />
          <SidebarInset className="flex flex-1 flex-col overflow-hidden">
            <header className="flex h-16 shrink-0 items-center gap-2 border-b bg-white px-4">
              <SidebarTrigger className="-ml-1" />
              <div className="flex-1">
                <Header />
              </div>
            </header>
            <main className="flex-1 overflow-y-auto p-6">
              {renderActiveModule()}
            </main>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </MaintenanceProvider>
  );
};

export default Index;
