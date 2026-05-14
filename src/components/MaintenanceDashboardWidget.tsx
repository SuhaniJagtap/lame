
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, AlertTriangle, CheckCircle, Wrench } from 'lucide-react';
import { useMaintenanceContext } from '@/contexts/MaintenanceContext';
import { StatusChangeButton } from './StatusChangeButton';

export const MaintenanceDashboardWidget = () => {
  const { schedules, updateSchedule } = useMaintenanceContext();

  const today = new Date();
  const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

  const overdue = schedules.filter(s => s.status === 'overdue');
  const upcoming = schedules.filter(s => {
    const scheduleDate = new Date(s.scheduledDate);
    return s.status === 'scheduled' && scheduleDate <= nextWeek;
  });
  const completed = schedules.filter(s => s.status === 'completed');

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleStatusChange = (scheduleId: string, newStatus: 'scheduled' | 'overdue' | 'completed') => {
    updateSchedule(scheduleId, { status: newStatus });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Wrench className="w-5 h-5" />
            <span>Maintenance Overview</span>
          </div>
          <Button variant="outline" size="sm">
            View All
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-3 bg-red-50 rounded-lg">
            <div className="flex items-center justify-center space-x-1 mb-1">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              <span className="text-2xl font-bold text-red-600">{overdue.length}</span>
            </div>
            <p className="text-sm text-red-700">Overdue</p>
          </div>
          <div className="text-center p-3 bg-yellow-50 rounded-lg">
            <div className="flex items-center justify-center space-x-1 mb-1">
              <Calendar className="w-4 h-4 text-yellow-600" />
              <span className="text-2xl font-bold text-yellow-600">{upcoming.length}</span>
            </div>
            <p className="text-sm text-yellow-700">This Week</p>
          </div>
          <div className="text-center p-3 bg-green-50 rounded-lg">
            <div className="flex items-center justify-center space-x-1 mb-1">
              <CheckCircle className="w-4 h-4 text-green-600" />
              <span className="text-2xl font-bold text-green-600">{completed.length}</span>
            </div>
            <p className="text-sm text-green-700">Completed</p>
          </div>
        </div>

        {/* Urgent Items */}
        {(overdue.length > 0 || upcoming.length > 0) && (
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">Requires Attention</h4>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {/* Overdue items first */}
              {overdue.slice(0, 3).map((schedule) => (
                <div key={schedule.id} className="flex items-center justify-between p-2 bg-red-50 border border-red-200 rounded">
                  <div className="flex-1">
                    <p className="font-medium text-sm text-red-800">{schedule.maintenanceType}</p>
                    <p className="text-xs text-red-600">{schedule.vehicleId} • Due: {new Date(schedule.scheduledDate).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge className={getPriorityColor(schedule.priority)} variant="secondary">
                      {schedule.priority}
                    </Badge>
                    <Badge variant="destructive">
                      Overdue
                    </Badge>
                    <StatusChangeButton
                      currentStatus={schedule.status}
                      onStatusChange={(newStatus) => handleStatusChange(schedule.id, newStatus)}
                      size="sm"
                      variant="ghost"
                    />
                  </div>
                </div>
              ))}
              
              {/* Upcoming items */}
              {upcoming.slice(0, 3 - overdue.length).map((schedule) => (
                <div key={schedule.id} className="flex items-center justify-between p-2 bg-yellow-50 border border-yellow-200 rounded">
                  <div className="flex-1">
                    <p className="font-medium text-sm text-yellow-800">{schedule.maintenanceType}</p>
                    <p className="text-xs text-yellow-600">{schedule.vehicleId} • Due: {new Date(schedule.scheduledDate).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge className={getPriorityColor(schedule.priority)} variant="secondary">
                      {schedule.priority}
                    </Badge>
                    <Badge className="bg-yellow-100 text-yellow-800">
                      Upcoming
                    </Badge>
                    <StatusChangeButton
                      currentStatus={schedule.status}
                      onStatusChange={(newStatus) => handleStatusChange(schedule.id, newStatus)}
                      size="sm"
                      variant="ghost"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {overdue.length === 0 && upcoming.length === 0 && (
          <div className="text-center py-6 text-gray-500">
            <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-500" />
            <p className="text-sm">All maintenance is up to date!</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
