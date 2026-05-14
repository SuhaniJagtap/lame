
import React, { createContext, useContext, useState, useEffect } from 'react';

interface MaintenanceSchedule {
  id: string;
  vehicleId: string;
  maintenanceType: string;
  scheduledDate: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  status: 'scheduled' | 'overdue' | 'completed';
}

interface MaintenanceContextType {
  schedules: MaintenanceSchedule[];
  addSchedule: (schedule: Omit<MaintenanceSchedule, 'id'>) => void;
  updateSchedule: (id: string, updates: Partial<MaintenanceSchedule>) => void;
  deleteSchedule: (id: string) => void;
  getVehicleMaintenanceStatus: (vehicleId: string) => {
    nextDue: string | null;
    hasOverdue: boolean;
    upcomingCount: number;
  };
}

const MaintenanceContext = createContext<MaintenanceContextType | undefined>(undefined);

export const useMaintenanceContext = () => {
  const context = useContext(MaintenanceContext);
  if (!context) {
    throw new Error('useMaintenanceContext must be used within a MaintenanceProvider');
  }
  return context;
};

export const MaintenanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [schedules, setSchedules] = useState<MaintenanceSchedule[]>([
    {
      id: '1',
      vehicleId: 'GJ-01-AB-1234',
      maintenanceType: 'Oil Change',
      scheduledDate: '2024-08-15',
      description: 'Regular engine oil change',
      priority: 'medium',
      status: 'scheduled'
    },
    {
      id: '2',
      vehicleId: 'MH-02-CD-5678',
      maintenanceType: 'Tire Inspection',
      scheduledDate: '2024-08-12',
      description: 'Check tire pressure and wear',
      priority: 'high',
      status: 'overdue'
    },
    {
      id: '3',
      vehicleId: 'KA-03-EF-9012',
      maintenanceType: 'Engine Service',
      scheduledDate: '2024-08-20',
      description: 'Complete engine service and diagnostics',
      priority: 'high',
      status: 'scheduled'
    }
  ]);

  // Auto-update overdue status
  useEffect(() => {
    const updateOverdueStatus = () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      setSchedules(prev => prev.map(schedule => {
        const scheduledDate = new Date(schedule.scheduledDate);
        scheduledDate.setHours(0, 0, 0, 0);
        
        if (schedule.status === 'scheduled' && scheduledDate < today) {
          return { ...schedule, status: 'overdue' as const };
        }
        return schedule;
      }));
    };

    updateOverdueStatus();
    const interval = setInterval(updateOverdueStatus, 24 * 60 * 60 * 1000); // Check daily
    
    return () => clearInterval(interval);
  }, []);

  const addSchedule = (schedule: Omit<MaintenanceSchedule, 'id'>) => {
    const newSchedule = {
      ...schedule,
      id: Date.now().toString()
    };
    setSchedules(prev => [...prev, newSchedule]);
  };

  const updateSchedule = (id: string, updates: Partial<MaintenanceSchedule>) => {
    setSchedules(prev => prev.map(schedule => 
      schedule.id === id ? { ...schedule, ...updates } : schedule
    ));
  };

  const deleteSchedule = (id: string) => {
    setSchedules(prev => prev.filter(schedule => schedule.id !== id));
  };

  const getVehicleMaintenanceStatus = (vehicleId: string) => {
    const vehicleSchedules = schedules.filter(s => s.vehicleId === vehicleId && s.status !== 'completed');
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    const overdue = vehicleSchedules.filter(s => s.status === 'overdue');
    const upcoming = vehicleSchedules.filter(s => {
      const scheduleDate = new Date(s.scheduledDate);
      return s.status === 'scheduled' && scheduleDate <= nextWeek;
    });
    
    const nextScheduled = vehicleSchedules
      .filter(s => s.status === 'scheduled')
      .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime())[0];

    return {
      nextDue: nextScheduled?.scheduledDate || null,
      hasOverdue: overdue.length > 0,
      upcomingCount: upcoming.length
    };
  };

  return (
    <MaintenanceContext.Provider value={{
      schedules,
      addSchedule,
      updateSchedule,
      deleteSchedule,
      getVehicleMaintenanceStatus
    }}>
      {children}
    </MaintenanceContext.Provider>
  );
};
