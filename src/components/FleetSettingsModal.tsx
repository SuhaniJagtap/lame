import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Bell, Navigation, Fuel, Clock, MapPin, Calendar, Plus, Trash2, Edit } from 'lucide-react';
import { useMaintenanceContext } from '@/contexts/MaintenanceContext';
import { StatusChangeButton } from './StatusChangeButton';

interface FleetSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FleetSettingsModal: React.FC<FleetSettingsModalProps> = ({
  isOpen,
  onClose
}) => {
  const { schedules, addSchedule, deleteSchedule, updateSchedule } = useMaintenanceContext();
  
  const [settings, setSettings] = useState({
    autoRefresh: true,
    refreshInterval: 30,
    alertsEnabled: true,
    fuelAlerts: true,
    fuelAlertLevel: 25,
    maintenanceAlerts: true,
    routeDeviationAlerts: true,
    trackingAccuracy: 'high',
    mapStyle: 'satellite',
    maxSpeed: 80,
    idleTimeout: 15
  });

  const [newSchedule, setNewSchedule] = useState({
    vehicleId: '',
    maintenanceType: '',
    scheduledDate: '',
    description: '',
    priority: 'medium' as 'low' | 'medium' | 'high'
  });

  const [editingSchedule, setEditingSchedule] = useState<{
    id: string;
    vehicleId: string;
    maintenanceType: string;
    scheduledDate: string;
    description: string;
    priority: 'low' | 'medium' | 'high';
  } | null>(null);

  const handleSettingChange = (key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSave = () => {
    console.log('Fleet settings saved:', settings);
    console.log('Maintenance schedules saved:', schedules);
    // Here you would typically save to your backend
    onClose();
  };

  const addMaintenanceSchedule = () => {
    if (newSchedule.vehicleId && newSchedule.maintenanceType && newSchedule.scheduledDate) {
      addSchedule({
        ...newSchedule,
        status: 'scheduled'
      });
      setNewSchedule({
        vehicleId: '',
        maintenanceType: '',
        scheduledDate: '',
        description: '',
        priority: 'medium'
      });
    }
  };

  const startEditingSchedule = (schedule: any) => {
    setEditingSchedule({
      id: schedule.id,
      vehicleId: schedule.vehicleId,
      maintenanceType: schedule.maintenanceType,
      scheduledDate: schedule.scheduledDate,
      description: schedule.description,
      priority: schedule.priority
    });
  };

  const saveEditedSchedule = () => {
    if (editingSchedule && editingSchedule.vehicleId && editingSchedule.maintenanceType && editingSchedule.scheduledDate) {
      updateSchedule(editingSchedule.id, {
        vehicleId: editingSchedule.vehicleId,
        maintenanceType: editingSchedule.maintenanceType,
        scheduledDate: editingSchedule.scheduledDate,
        description: editingSchedule.description,
        priority: editingSchedule.priority
      });
      setEditingSchedule(null);
    }
  };

  const cancelEdit = () => {
    setEditingSchedule(null);
  };

  const deleteMaintenanceSchedule = (id: string) => {
    deleteSchedule(id);
  };

  const handleStatusChange = (scheduleId: string, newStatus: 'scheduled' | 'overdue' | 'completed') => {
    updateSchedule(scheduleId, { status: newStatus });
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <span>Fleet Settings</span>
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="general" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="tracking">Tracking</TabsTrigger>
            <TabsTrigger value="alerts">Alerts</TabsTrigger>
            <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Display Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Auto-refresh dashboard</Label>
                    <p className="text-sm text-gray-500">Automatically update vehicle data</p>
                  </div>
                  <Switch
                    checked={settings.autoRefresh}
                    onCheckedChange={(checked) => handleSettingChange('autoRefresh', checked)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Refresh interval (seconds)</Label>
                  <Input
                    type="number"
                    value={settings.refreshInterval}
                    onChange={(e) => handleSettingChange('refreshInterval', parseInt(e.target.value))}
                    min="5"
                    max="300"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Map style</Label>
                  <select
                    className="w-full p-2 border rounded-md"
                    value={settings.mapStyle}
                    onChange={(e) => handleSettingChange('mapStyle', e.target.value)}
                  >
                    <option value="street">Street</option>
                    <option value="satellite">Satellite</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tracking" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <MapPin className="w-5 h-5" />
                  <span>Tracking Configuration</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Tracking accuracy</Label>
                  <select
                    className="w-full p-2 border rounded-md"
                    value={settings.trackingAccuracy}
                    onChange={(e) => handleSettingChange('trackingAccuracy', e.target.value)}
                  >
                    <option value="low">Low (1-2 minutes)</option>
                    <option value="medium">Medium (30-60 seconds)</option>
                    <option value="high">High (10-30 seconds)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label>Speed limit (km/h)</Label>
                  <Input
                    type="number"
                    value={settings.maxSpeed}
                    onChange={(e) => handleSettingChange('maxSpeed', parseInt(e.target.value))}
                    min="20"
                    max="120"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Idle timeout (minutes)</Label>
                  <Input
                    type="number"
                    value={settings.idleTimeout}
                    onChange={(e) => handleSettingChange('idleTimeout', parseInt(e.target.value))}
                    min="5"
                    max="60"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="alerts" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Bell className="w-5 h-5" />
                  <span>Alert Configuration</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Enable alerts</Label>
                    <p className="text-sm text-gray-500">Master switch for all alerts</p>
                  </div>
                  <Switch
                    checked={settings.alertsEnabled}
                    onCheckedChange={(checked) => handleSettingChange('alertsEnabled', checked)}
                  />
                </div>

                <Separator />

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="flex items-center space-x-2">
                        <Fuel className="w-4 h-4" />
                        <span>Fuel level alerts</span>
                      </Label>
                      <p className="text-sm text-gray-500">Alert when fuel drops below threshold</p>
                    </div>
                    <Switch
                      checked={settings.fuelAlerts}
                      onCheckedChange={(checked) => handleSettingChange('fuelAlerts', checked)}
                    />
                  </div>
                  
                  {settings.fuelAlerts && (
                    <div className="ml-6 space-y-2">
                      <Label>Fuel alert threshold (%)</Label>
                      <Input
                        type="number"
                        value={settings.fuelAlertLevel}
                        onChange={(e) => handleSettingChange('fuelAlertLevel', parseInt(e.target.value))}
                        min="5"
                        max="50"
                        className="w-24"
                      />
                      <p className="text-xs text-gray-500">Alert when fuel level drops below {settings.fuelAlertLevel}%</p>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Maintenance alerts</Label>
                    <p className="text-sm text-gray-500">Scheduled maintenance reminders</p>
                  </div>
                  <Switch
                    checked={settings.maintenanceAlerts}
                    onCheckedChange={(checked) => handleSettingChange('maintenanceAlerts', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="flex items-center space-x-2">
                      <Navigation className="w-4 h-4" />
                      <span>Route deviation alerts</span>
                    </Label>
                    <p className="text-sm text-gray-500">Alert when vehicles deviate from planned routes</p>
                  </div>
                  <Switch
                    checked={settings.routeDeviationAlerts}
                    onCheckedChange={(checked) => handleSettingChange('routeDeviationAlerts', checked)}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="maintenance" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-5 h-5" />
                    <span>Maintenance Scheduler</span>
                  </div>
                  <Button 
                    size="sm" 
                    className="flex items-center space-x-1"
                    onClick={addMaintenanceSchedule}
                    disabled={!newSchedule.vehicleId || !newSchedule.maintenanceType || !newSchedule.scheduledDate}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Schedule</span>
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Add New Schedule Form */}
                <div className="bg-gray-50 p-4 rounded-lg space-y-4">
                  <h4 className="font-medium text-gray-900">Schedule New Maintenance</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Vehicle ID</Label>
                      <select
                        className="w-full p-2 border rounded-md"
                        value={newSchedule.vehicleId}
                        onChange={(e) => setNewSchedule(prev => ({ ...prev, vehicleId: e.target.value }))}
                      >
                        <option value="">Select Vehicle</option>
                        <option value="GJ-01-AB-1234">GJ-01-AB-1234</option>
                        <option value="MH-02-CD-5678">MH-02-CD-5678</option>
                        <option value="KA-03-EF-9012">KA-03-EF-9012</option>
                        <option value="TN-04-GH-3456">TN-04-GH-3456</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label>Maintenance Type</Label>
                      <select
                        className="w-full p-2 border rounded-md"
                        value={newSchedule.maintenanceType}
                        onChange={(e) => setNewSchedule(prev => ({ ...prev, maintenanceType: e.target.value }))}
                      >
                        <option value="">Select Type</option>
                        <option value="Oil Change">Oil Change</option>
                        <option value="Tire Inspection">Tire Inspection</option>
                        <option value="Brake Check">Brake Check</option>
                        <option value="Engine Service">Engine Service</option>
                        <option value="Safety Inspection">Safety Inspection</option>
                        <option value="Cleaning">Vehicle Cleaning</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label>Scheduled Date</Label>
                      <Input
                        type="date"
                        value={newSchedule.scheduledDate}
                        onChange={(e) => setNewSchedule(prev => ({ ...prev, scheduledDate: e.target.value }))}
                        min={new Date().toISOString().split('T')[0]}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Priority</Label>
                      <select
                        className="w-full p-2 border rounded-md"
                        value={newSchedule.priority}
                        onChange={(e) => setNewSchedule(prev => ({ ...prev, priority: e.target.value as 'low' | 'medium' | 'high' }))}
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>
                    <div className="col-span-2 space-y-2">
                      <Label>Description</Label>
                      <Input
                        value={newSchedule.description}
                        onChange={(e) => setNewSchedule(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Describe the maintenance task..."
                      />
                    </div>
                  </div>
                </div>

                {/* Existing Schedules */}
                <div className="space-y-3">
                  <h4 className="font-medium text-gray-900">Scheduled Maintenance ({schedules.length})</h4>
                  {schedules.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                      <p>No maintenance scheduled</p>
                      <p className="text-sm">Add your first maintenance schedule above</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {schedules.map((schedule) => (
                        <div key={schedule.id} className="border rounded-lg p-4 bg-white">
                          {editingSchedule && editingSchedule.id === schedule.id ? (
                            /* Edit Form */
                            <div className="space-y-4">
                              <div className="flex items-center justify-between mb-3">
                                <h5 className="font-medium text-gray-900">Edit Maintenance Schedule</h5>
                                <div className="flex space-x-2">
                                  <Button size="sm" onClick={saveEditedSchedule} disabled={!editingSchedule.vehicleId || !editingSchedule.maintenanceType || !editingSchedule.scheduledDate}>
                                    Save
                                  </Button>
                                  <Button size="sm" variant="outline" onClick={cancelEdit}>
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label>Vehicle ID</Label>
                                  <select
                                    className="w-full p-2 border rounded-md"
                                    value={editingSchedule.vehicleId}
                                    onChange={(e) => setEditingSchedule(prev => prev ? { ...prev, vehicleId: e.target.value } : null)}
                                  >
                                    <option value="">Select Vehicle</option>
                                    <option value="GJ-01-AB-1234">GJ-01-AB-1234</option>
                                    <option value="MH-02-CD-5678">MH-02-CD-5678</option>
                                    <option value="KA-03-EF-9012">KA-03-EF-9012</option>
                                    <option value="TN-04-GH-3456">TN-04-GH-3456</option>
                                  </select>
                                </div>
                                <div className="space-y-2">
                                  <Label>Maintenance Type</Label>
                                  <select
                                    className="w-full p-2 border rounded-md"
                                    value={editingSchedule.maintenanceType}
                                    onChange={(e) => setEditingSchedule(prev => prev ? { ...prev, maintenanceType: e.target.value } : null)}
                                  >
                                    <option value="">Select Type</option>
                                    <option value="Oil Change">Oil Change</option>
                                    <option value="Tire Inspection">Tire Inspection</option>
                                    <option value="Brake Check">Brake Check</option>
                                    <option value="Engine Service">Engine Service</option>
                                    <option value="Safety Inspection">Safety Inspection</option>
                                    <option value="Cleaning">Vehicle Cleaning</option>
                                  </select>
                                </div>
                                <div className="space-y-2">
                                  <Label>Scheduled Date</Label>
                                  <Input
                                    type="date"
                                    value={editingSchedule.scheduledDate}
                                    onChange={(e) => setEditingSchedule(prev => prev ? { ...prev, scheduledDate: e.target.value } : null)}
                                    min={new Date().toISOString().split('T')[0]}
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label>Priority</Label>
                                  <select
                                    className="w-full p-2 border rounded-md"
                                    value={editingSchedule.priority}
                                    onChange={(e) => setEditingSchedule(prev => prev ? { ...prev, priority: e.target.value as 'low' | 'medium' | 'high' } : null)}
                                  >
                                    <option value="low">Low</option>
                                    <option value="medium">Medium</option>
                                    <option value="high">High</option>
                                  </select>
                                </div>
                                <div className="col-span-2 space-y-2">
                                  <Label>Description</Label>
                                  <Input
                                    value={editingSchedule.description}
                                    onChange={(e) => setEditingSchedule(prev => prev ? { ...prev, description: e.target.value } : null)}
                                    placeholder="Describe the maintenance task..."
                                  />
                                </div>
                              </div>
                            </div>
                          ) : (
                            /* Display Mode */
                            <>
                              <div className="flex items-start justify-between mb-3">
                                <div>
                                  <h5 className="font-medium text-gray-900">{schedule.maintenanceType}</h5>
                                  <p className="text-sm text-gray-600">Vehicle: {schedule.vehicleId}</p>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <Badge className={getPriorityColor(schedule.priority)}>
                                    {schedule.priority}
                                  </Badge>
                                  <Badge className={getStatusColor(schedule.status)}>
                                    {schedule.status}
                                  </Badge>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => startEditingSchedule(schedule)}
                                  >
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => deleteMaintenanceSchedule(schedule.id)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <span className="text-gray-500">Scheduled Date:</span>
                                  <p className="font-medium">{new Date(schedule.scheduledDate).toLocaleDateString()}</p>
                                </div>
                                <div>
                                  <span className="text-gray-500">Description:</span>
                                  <p>{schedule.description}</p>
                                </div>
                              </div>
                              <div className="flex justify-between items-center mt-3">
                                <StatusChangeButton
                                  currentStatus={schedule.status}
                                  onStatusChange={(newStatus) => handleStatusChange(schedule.id, newStatus)}
                                  size="sm"
                                  variant="outline"
                                />
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave}>
            Save Settings
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
