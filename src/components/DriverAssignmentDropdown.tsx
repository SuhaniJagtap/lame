import React, { useState } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Users, UserX } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

interface Driver {
  id: string;
  first_name: string;
  last_name: string;
  status: string;
}

interface DriverAssignmentDropdownProps {
  vehicleId: string;
  vehicleDbId: string;
  currentDriver?: Driver | null;
  availableDrivers: Driver[];
  onAssignmentChange: () => void;
}

export const DriverAssignmentDropdown: React.FC<DriverAssignmentDropdownProps> = ({
  vehicleId,
  vehicleDbId,
  currentDriver,
  availableDrivers,
  onAssignmentChange,
}) => {
  const { customAuth } = useAuth();
  const customSession = customAuth.customSession;
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Show active drivers who are not assigned to other vehicles, plus the currently assigned driver
  const selectableDrivers = availableDrivers.filter(driver => {
    // Always include the currently assigned driver
    if (driver.id === currentDriver?.id) return true;
    // Only include active drivers who are not assigned to any vehicle
    return driver.status === 'active';
  });

  const handleDriverAssignment = async (driverId: string) => {
    if (!customSession?.sessionToken) {
      toast.error('Authentication required');
      return;
    }

    setIsLoading(true);
    try {
      const updates = {
        driver_id: driverId === 'unassign' ? null : driverId
      };

      const { error } = await rpc('update_vehicle', {
        session_token: customSession.sessionToken,
        p_vehicle_id: vehicleDbId,
        updates
      });

      if (error) {
        console.error('Error updating vehicle assignment:', error);
        toast.error(`Failed to update driver assignment: ${error.message}`);
        return;
      }

      const assignedDriver = driverId === 'unassign' ? null : selectableDrivers.find(d => d.id === driverId);
      
      if (driverId === 'unassign') {
        toast.success(`Driver unassigned from vehicle ${vehicleId}`);
      } else {
        toast.success(`${assignedDriver?.first_name} ${assignedDriver?.last_name} assigned to vehicle ${vehicleId}`);
      }

      onAssignmentChange();
      // Keep dropdown closed after successful assignment/unassignment
      setIsOpen(false);
    } catch (error) {
      console.error('Error updating driver assignment:', error);
      toast.error('Failed to update driver assignment');
    } finally {
      setIsLoading(false);
    }
  };

  const currentDriverName = currentDriver 
    ? `${currentDriver.first_name} ${currentDriver.last_name}` 
    : 'No driver assigned';

  return (
    <div className="w-full">
      <Select 
        open={isOpen} 
        onOpenChange={setIsOpen}
        value={currentDriver?.id || 'unassign'}
        onValueChange={handleDriverAssignment}
        disabled={isLoading}
      >
        <SelectTrigger className="w-full h-auto p-3 text-left bg-white/80 border border-gray-200 shadow-sm hover:bg-white hover:border-blue-300 transition-all duration-200 rounded-lg cursor-pointer">
          <div className="flex items-center gap-2 w-full">
            {currentDriver ? (
              <Users className="w-4 h-4 text-blue-600 shrink-0" />
            ) : (
              <UserX className="w-4 h-4 text-gray-400 shrink-0" />
            )}
            <SelectValue>
              <span className={`text-sm ${currentDriver ? 'text-gray-900 font-medium' : 'text-gray-600'}`}>
                {isLoading ? 'Updating...' : currentDriverName}
              </span>
            </SelectValue>
          </div>
        </SelectTrigger>
        <SelectContent className="w-full min-w-[220px] max-h-60 z-[60] bg-white border border-gray-200 shadow-lg rounded-lg">
          <SelectItem value="unassign" className="cursor-pointer">
            <div className="flex items-center gap-2">
              <UserX className="w-4 h-4 text-gray-400" />
              <span>Unassign driver</span>
            </div>
          </SelectItem>
          {selectableDrivers.length > 0 && (
            <>
              <div className="px-3 py-2 text-xs font-medium text-gray-500 bg-gray-50/80 border-t border-gray-100">
                Available Drivers
              </div>
              {selectableDrivers.map((driver) => (
                <SelectItem key={driver.id} value={driver.id} className="cursor-pointer">
                  <div className="flex items-center gap-2 w-full">
                    <Users className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="flex-1">{driver.first_name} {driver.last_name}</span>
                    {driver.id === currentDriver?.id && (
                      <span className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full font-medium ml-2">
                        Currently Assigned
                      </span>
                    )}
                  </div>
                </SelectItem>
              ))}
            </>
          )}
          {selectableDrivers.filter(d => d.id !== currentDriver?.id).length === 0 && !currentDriver && (
            <div className="px-3 py-3 text-xs text-gray-500 italic text-center">
              No available drivers
            </div>
          )}
        </SelectContent>
      </Select>
    </div>
  );
};