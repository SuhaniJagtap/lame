import React from 'react';
import { useLocation, NavLink, useNavigate } from 'react-router-dom';
import { Building2, Users, Settings, BarChart3, Shield, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';

const SuperAdminSidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const sidebarItems = [
    {
      icon: BarChart3,
      label: 'Dashboard',
      path: '/super-admin/dashboard'
    },
    {
      icon: Building2,
      label: 'Companies',
      path: '/super-admin/companies'
    },
    {
      icon: Users,
      label: 'User Management',
      path: '/super-admin/users'
    },
    {
      icon: Shield,
      label: 'Security',
      path: '/super-admin/security'
    },
    {
      icon: Settings,
      label: 'Settings',
      path: '/super-admin/settings'
    }
  ];

  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="fixed left-0 top-0 w-64 bg-gray-900 text-white h-screen flex flex-col z-40">
      {/* Header */}
      <div className="p-6 border-b border-gray-700">
        <h2 className="text-xl font-bold">Super Admin</h2>
        <p className="text-gray-400 text-sm">System Management</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {sidebarItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={`flex items-center space-x-3 p-3 rounded-lg transition-all duration-200 ${
                  isActive(item.path)
                    ? 'bg-blue-600 text-white shadow-lg scale-105'
                    : 'text-gray-300 hover:bg-gray-800 hover:text-white hover:scale-105 hover:shadow-md'
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-700">
        <Button 
          variant="ghost" 
          className="w-full justify-start text-gray-300 hover:text-white hover:bg-gray-800"
          onClick={handleSignOut}
        >
          <LogOut className="w-5 h-5 mr-3" />
          Sign Out
        </Button>
      </div>
    </div>
  );
};

export default SuperAdminSidebar;