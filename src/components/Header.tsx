
import React, { useState } from 'react';
import { Bell, Search, User, ChevronDown, LogOut, Settings, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { SidebarTrigger } from '@/components/ui/sidebar';

export const Header = () => {
  const { user, userProfile, signOut, customAuth } = useAuth();
  const navigate = useNavigate();
  const [notifications] = useState([
    { id: 1, message: "Vehicle MH-14-AB-1234 maintenance due", time: "5 min ago", unread: true },
    { id: 2, message: "Route assignment completed for 3 vehicles", time: "15 min ago", unread: true },
    { id: 3, message: "Compliance document expires in 7 days", time: "1 hour ago", unread: false },
  ]);

  const unreadCount = notifications.filter(n => n.unread).length;

  const handleSignOut = async () => {
    try {
      await signOut();
      toast.success('Signed out successfully');
      navigate('/auth/login');
    } catch (error) {
      console.error('Error signing out:', error);
      toast.error('Failed to sign out');
    }
  };

  const handleProfileClick = () => {
    navigate('/settings');
    toast.info('Profile settings opened');
  };

  const handleSettingsClick = () => {
    navigate('/settings');
    toast.info('Settings opened');
  };

  const handleHelpClick = () => {
    toast.info('Help & Support - Feature coming soon!');
  };

  // Get display name and role from user profile or fallback to user data
  const displayName = userProfile?.name || user?.user_metadata?.name || user?.email?.split('@')[0] || 'User';
  const displayRole = userProfile?.role 
    ? userProfile.role.charAt(0).toUpperCase() + userProfile.role.slice(1).replace('_', ' ')
    : (customAuth?.isAuthenticated ? 'Technician' : 'User');
  const displayEmail = userProfile?.email || user?.email || '';
  const displayOrganization = 'MIS Dashboard'; // You can make this dynamic if you have organization data

  return (
    <div className="flex items-center justify-between w-full">
      {/* Left: Sidebar trigger + Search */}
      <div className="flex items-center gap-2 flex-1">
        <SidebarTrigger className="hidden md:inline-flex" />
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search vehicles, drivers, routes..."
              className="pl-10 bg-gray-50 border-gray-200 focus:bg-white transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Right Side - Notifications and User Menu */}
      <div className="flex items-center gap-4">
        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <Badge 
                  variant="destructive" 
                  className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center p-0 text-xs"
                >
                  {unreadCount}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 bg-white border border-gray-200 shadow-lg">
            <DropdownMenuLabel className="font-semibold">Notifications</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {notifications.map((notification) => (
              <DropdownMenuItem key={notification.id} className="flex flex-col items-start p-3 hover:bg-gray-50">
                <div className="flex items-start justify-between w-full">
                  <p className={`text-sm ${notification.unread ? 'font-medium text-gray-900' : 'text-gray-600'}`}>
                    {notification.message}
                  </p>
                  {notification.unread && (
                    <div className="w-2 h-2 bg-blue-600 rounded-full mt-1 ml-2"></div>
                  )}
                </div>
                <span className="text-xs text-gray-500 mt-1">{notification.time}</span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-center py-2 text-blue-600 hover:bg-blue-50">
              View all notifications
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-3 px-3 py-2 h-auto">
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              <div className="hidden md:block text-left">
                <p className="text-sm font-medium text-gray-900">{displayName}</p>
                <p className="text-xs text-gray-600">{displayRole}</p>
              </div>
              <ChevronDown className="w-4 h-4 text-gray-500" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 bg-white border border-gray-200 shadow-lg">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium text-gray-900">{displayName}</p>
                <p className="text-xs text-gray-600">{displayEmail}</p>
                <p className="text-xs text-gray-500">{displayOrganization}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="hover:bg-gray-50 cursor-pointer" onClick={handleProfileClick}>
              <User className="w-4 h-4 mr-2" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem className="hover:bg-gray-50 cursor-pointer" onClick={handleSettingsClick}>
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem className="hover:bg-gray-50 cursor-pointer" onClick={handleHelpClick}>
              <HelpCircle className="w-4 h-4 mr-2" />
              Help & Support
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              className="text-red-600 hover:bg-red-50 cursor-pointer" 
              onClick={handleSignOut}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};
