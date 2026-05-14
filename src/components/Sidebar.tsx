
import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Truck,
  Users,
  DollarSign,
  BarChart3,
  Settings,
  FileText,
  AlertTriangle,
  Building,
  UserCheck,
  LogOut
} from 'lucide-react';
import { PermissionGate } from './PermissionGate';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';

const sidebarItems = [
  { 
    icon: LayoutDashboard, 
    label: 'Dashboard', 
    path: '/dashboard',
    // Dashboard is accessible to everyone
  },
  { 
    icon: Truck, 
    label: 'Fleet Management', 
    path: '/fleet',
    permission: 'can_manage_vehicles' as const
  },
  { 
    icon: UserCheck, 
    label: 'Drivers', 
    path: '/drivers',
    permission: 'can_manage_drivers' as const
  },
  { 
    icon: AlertTriangle, 
    label: 'Issues', 
    path: '/issues',
    // Issues can be viewed by technicians and above
    roles: ['owner', 'manager', 'technician']
  },
  { 
    icon: FileText, 
    label: 'Compliance Hub', 
    path: '/compliance',
    permission: 'can_view_compliance' as const
  },
  { 
    icon: BarChart3, 
    label: 'CRM', 
    path: '/crm',
    // CRM typically for managers and owners
    roles: ['owner', 'manager']
  },
  { 
    icon: Building, 
    label: 'Inventory', 
    path: '/inventory',
    // Inventory can be accessed by most roles
    roles: ['owner', 'manager', 'technician']
  },
  { 
    icon: Users, 
    label: 'User Management', 
    path: '/users',
    permission: 'can_manage_users' as const
  },
  { 
    icon: DollarSign, 
    label: 'Billing', 
    path: '/billing',
    permission: 'can_view_billing' as const
  },
  { 
    icon: Settings, 
    label: 'Settings', 
    path: '/settings',
    // Settings accessible to owners and managers
    roles: ['owner', 'manager']
  },
];

export const Sidebar = () => {
  const location = useLocation();
  const { signOut, customAuth } = useAuth();

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <div className="w-64 bg-white shadow-lg h-full border-r border-gray-200 flex flex-col">
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-xl font-bold text-gray-900">MIS Dashboard</h1>
        {customAuth.userProfile && (
          <p className="text-sm text-gray-600 mt-1">
            Welcome, {customAuth.userProfile.name}
          </p>
        )}
      </div>
      
      <nav className="mt-6 flex-1">
        <ul className="space-y-2 px-4">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <PermissionGate
                key={item.path}
                permission={item.permission}
                roles={item.roles}
              >
                <li>
                  <Link
                    to={item.path}
                    className={cn(
                      "flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors",
                      isActive
                        ? "bg-blue-50 text-blue-700 border-r-2 border-blue-700"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    )}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{item.label}</span>
                  </Link>
                </li>
              </PermissionGate>
            );
          })}
        </ul>
      </nav>

      <div className="p-4 border-t border-gray-200">
        <Button 
          onClick={handleSignOut}
          variant="outline"
          className="w-full flex items-center space-x-2"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </Button>
      </div>
    </div>
  );
};
