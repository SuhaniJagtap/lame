
import { useAuth } from '@/contexts/AuthContext';

export type Permission = 
  | 'can_view_reports'
  | 'can_manage_users'
  | 'can_manage_vehicles'
  | 'can_manage_drivers'
  | 'can_view_compliance'
  | 'can_manage_compliance'
  | 'can_view_maintenance'
  | 'can_manage_maintenance'
  | 'can_view_billing'
  | 'can_manage_billing'
  | 'can_view_crm'
  | 'can_manage_crm'
  | 'can_view_inventory'
  | 'can_manage_inventory';

export const usePermissions = () => {
  const { userProfile, loading, customAuth } = useAuth();

  // Use custom auth profile if available, otherwise fall back to regular profile
  const activeProfile = customAuth.userProfile || userProfile || null;

  const hasPermission = (permission: Permission): boolean => {
    if (!activeProfile) return false;
    
    // Owners, super_admin, and system_admin have all permissions
    if (activeProfile.role === 'owner' || activeProfile.role === 'super_admin' || activeProfile.role === 'system_admin') {
      return true;
    }
    
    // Check specific permissions
    return activeProfile.permissions?.[permission] === true;
  };

  const hasAnyPermission = (permissions: Permission[]): boolean => {
    return permissions.some(permission => hasPermission(permission));
  };

  const hasAllPermissions = (permissions: Permission[]): boolean => {
    return permissions.every(permission => hasPermission(permission));
  };

  const hasRole = (role: string): boolean => {
    if (!activeProfile) return false;
    return activeProfile.role === role;
  };

  const hasAnyRole = (roles: string[]): boolean => {
    if (!activeProfile) return false;
    return roles.includes(activeProfile.role);
  };

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    hasRole,
    hasAnyRole,
    loading: loading || customAuth.loading,
    userProfile: activeProfile
  };
};
