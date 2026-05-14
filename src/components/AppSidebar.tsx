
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
  Navigation
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { canSeeNav, type NavKey } from '@/config/rolePermissions';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

interface NavItem {
  key: NavKey;
  icon: React.ComponentType<any>;
  label: string;
  path: string;
}

const sidebarItems: NavItem[] = [
  { key: 'dashboard',  icon: LayoutDashboard, label: 'Dashboard',         path: '/dashboard'  },
  { key: 'fleet',      icon: Truck,           label: 'Fleet Management',  path: '/fleet'      },
  { key: 'drivers',    icon: UserCheck,       label: 'Drivers',           path: '/drivers'    },
  { key: 'routes',     icon: Navigation,      label: 'Routes & Tracking', path: '/routes'     },
  { key: 'issues',     icon: AlertTriangle,   label: 'Issues',            path: '/issues'     },
  { key: 'compliance', icon: FileText,        label: 'Compliance Hub',    path: '/compliance' },
  { key: 'crm',        icon: BarChart3,       label: 'CRM',               path: '/crm'        },
  { key: 'inventory',  icon: Building,        label: 'Inventory',         path: '/inventory'  },
  { key: 'analytics',  icon: BarChart3,       label: 'Analytics',         path: '/analytics'  },
  { key: 'users',      icon: Users,           label: 'User Management',   path: '/users'      },
  { key: 'billing',    icon: DollarSign,      label: 'Billing',           path: '/billing'    },
  { key: 'settings',   icon: Settings,        label: 'Settings',          path: '/settings'   },
];

export const AppSidebar = () => {
  const location = useLocation();
  const { state } = useSidebar();
  const { customAuth, userProfile } = useAuth();
  const role = customAuth.userProfile?.role || userProfile?.role;

  // Role indicator (for verification across all 6 roles): owner | manager |
  // fleet_manager | technician | compliance_officer | driver — sidebar visibility
  // is driven by ROLE_PERMISSIONS in src/config/rolePermissions.ts.
  const visibleItems = sidebarItems.filter(item => canSeeNav(role, item.key));

  const isActive = (path: string) => {
    if (path === '/dashboard' && (location.pathname === '/' || location.pathname === '/dashboard')) {
      return true;
    }
    return location.pathname === path;
  };

  return (
    <Sidebar className="border-r border-gray-200 bg-white">
      <SidebarHeader className="border-b border-gray-200 p-6">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
            <Truck className="h-4 w-4 text-white" />
          </div>
          {state === "expanded" && (
            <h1 className="text-xl font-bold text-gray-900">MIS Dashboard</h1>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton asChild isActive={active}>
                      <Link
                        to={item.path}
                        className={cn(
                          "flex items-center gap-3 rounded-lg px-3 py-2 transition-all duration-200",
                          active
                            ? "bg-blue-50 text-blue-700 font-medium shadow-sm scale-105"
                            : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 hover:scale-105 hover:shadow-sm"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
};
