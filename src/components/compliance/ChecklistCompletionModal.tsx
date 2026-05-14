import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckSquare, Square, AlertTriangle, Clock, CheckCircle, Send, Plus } from 'lucide-react';
import { ChecklistTemplate, ChecklistItem } from '@/types/checklist';
import { checklistService } from '@/services/checklistService';
import { CreateTemplateModal } from './CreateTemplateModal';
import { rpc } from '@/lib/rpc';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface ChecklistCompletionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (checklistData: any) => void;
}

interface Vehicle {
  id: string;
  vehicle_id: string;
  make?: string;
  model?: string;
  license_plate?: string;
}

interface Driver {
  id: string;
  first_name: string;
  last_name: string;
  employee_id?: string;
}

export const ChecklistCompletionModal: React.FC<ChecklistCompletionModalProps> = ({
  isOpen,
  onClose,
  onSubmit
}) => {
  const { customAuth } = useAuth();
  const [availableTemplates, setAvailableTemplates] = useState<ChecklistTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<ChecklistTemplate | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [routes] = useState<string[]>(['Route A-1', 'Route A-2', 'Route B-1', 'Route B-2', 'Route C-1']); // Static routes for now
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [selectedRoute, setSelectedRoute] = useState('');
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreateTemplate, setShowCreateTemplate] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadTemplates();
      fetchVehicles();
      fetchDrivers();
    }
  }, [isOpen]);

  useEffect(() => {
    if (selectedTemplate) {
      // Convert template items to checklist items
      const items: ChecklistItem[] = selectedTemplate.items.map((templateItem, index) => ({
        id: `item_${Date.now()}_${index}`,
        category: templateItem.category,
        item: templateItem.item,
        status: 'pending' as const,
        notes: '',
        isRequired: templateItem.isRequired,
        priority: templateItem.priority,
        lastUpdated: new Date().toISOString()
      }));
      setChecklistItems(items);
    }
  }, [selectedTemplate]);

  const loadTemplates = () => {
    const templates = checklistService.getAvailableTemplates();
    setAvailableTemplates(templates);
  };

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      const sessionToken = customAuth.customSession?.sessionToken;
      if (!sessionToken) {
        toast.error('Authentication required');
        return;
      }
      const { data, error } = await rpc('get_vehicles', { session_token: sessionToken });

      if (error) {
        console.error('Error fetching vehicles:', error);
        toast.error('Failed to load vehicles');
        return;
      }

      const mapped: Vehicle[] = ((data ?? []) as Array<Vehicle>)
        .map(v => ({
          id: v.id,
          vehicle_id: v.vehicle_id,
          make: v.make ?? undefined,
          model: v.model ?? undefined,
          license_plate: v.license_plate ?? undefined,
        }))
        .sort((a, b) => a.vehicle_id.localeCompare(b.vehicle_id));

      setVehicles(mapped);
    } catch (error) {
      console.error('Error fetching vehicles:', error);
      toast.error('Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  };

  const fetchDrivers = async () => {
    try {
      const sessionToken = customAuth.customSession?.sessionToken;
      if (!sessionToken) return;
      const { data, error } = await rpc('get_drivers', { session_token: sessionToken });

      if (error) {
        console.error('Error fetching drivers:', error);
        toast.error('Failed to load drivers');
        return;
      }

      const mapped: Driver[] = ((data ?? []) as Array<{
        id: string; first_name: string; last_name: string;
        employee_id: string | null; status: string | null;
      }>)
        .filter(d => d.status === 'active')
        .sort((a, b) => a.first_name.localeCompare(b.first_name))
        .map(d => ({
          id: d.id,
          first_name: d.first_name,
          last_name: d.last_name,
          employee_id: d.employee_id ?? undefined,
        } as Driver));

      setDrivers(mapped);
    } catch (error) {
      console.error('Error fetching drivers:', error);
      toast.error('Failed to load drivers');
    }
  };

  const handleTemplateSelect = (templateId: string) => {
    const template = availableTemplates.find(t => t.id === templateId);
    setSelectedTemplate(template || null);
  };

  const handleCreateTemplate = (templateData: Omit<ChecklistTemplate, 'id'>) => {
    const newTemplate = checklistService.createChecklistFromManualTemplate(templateData);
    loadTemplates(); // Refresh the templates list
    setSelectedTemplate(newTemplate);
    toast.success(`Template "${newTemplate.name}" created successfully!`);
  };

  const updateItemStatus = (itemId: string, status: 'completed' | 'issue' | 'pending') => {
    setChecklistItems(items => 
      items.map(item => 
        item.id === itemId 
          ? { ...item, status, lastUpdated: new Date().toISOString() }
          : item
      )
    );
  };

  const updateItemNotes = (itemId: string, notes: string) => {
    setChecklistItems(items => 
      items.map(item => 
        item.id === itemId 
          ? { ...item, notes, lastUpdated: new Date().toISOString() }
          : item
      )
    );
  };

  const handleSubmit = () => {
    if (!selectedTemplate || !selectedVehicleId || !selectedDriverId || !selectedRoute) return;

    const selectedVehicle = vehicles.find(v => v.id === selectedVehicleId);
    const selectedDriver = drivers.find(d => d.id === selectedDriverId);

    const completedChecklist = {
      templateId: selectedTemplate.id,
      templateName: selectedTemplate.name,
      vehicleNumber: selectedVehicle?.vehicle_id || '',
      driver: `${selectedDriver?.first_name} ${selectedDriver?.last_name}`,
      route: selectedRoute,
      items: checklistItems,
      completedAt: new Date().toISOString()
    };

    onSubmit(completedChecklist);
    resetForm();
    onClose();
  };

  const resetForm = () => {
    setSelectedTemplate(null);
    setSelectedVehicleId('');
    setSelectedDriverId('');
    setSelectedRoute('');
    setChecklistItems([]);
  };

  const getStatusIcon = (status: ChecklistItem['status']) => {
    switch (status) {
      case 'completed': return <CheckSquare className="w-5 h-5 text-green-600" />;
      case 'issue': return <AlertTriangle className="w-5 h-5 text-red-600" />;
      case 'pending': return <Square className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status: ChecklistItem['status']) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'issue': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const completedItems = checklistItems.filter(item => item.status === 'completed').length;
  const issueItems = checklistItems.filter(item => item.status === 'issue').length;
  const completionPercentage = checklistItems.length > 0 ? Math.round((completedItems / checklistItems.length) * 100) : 0;

  const canSubmit = selectedTemplate && selectedVehicleId && selectedDriverId && selectedRoute && checklistItems.length > 0;

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Checklist</DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Template Selection */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-medium">Select Checklist Template</Label>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCreateTemplate(true)}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create Template
                </Button>
              </div>
              <Select value={selectedTemplate?.id || ''} onValueChange={handleTemplateSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a checklist template" />
                </SelectTrigger>
                <SelectContent>
                  {availableTemplates.map(template => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name} ({template.items.length} items)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {selectedTemplate && (
                <div className="p-4 bg-blue-50 rounded-lg">
                  <h3 className="font-medium text-blue-900">{selectedTemplate.name}</h3>
                  <p className="text-sm text-blue-700 mt-1">{selectedTemplate.description}</p>
                  <div className="flex items-center space-x-4 mt-2 text-sm text-blue-600">
                    <span>{selectedTemplate.items.length} items</span>
                    {selectedTemplate.vehicleType && <span>Vehicle type: {selectedTemplate.vehicleType}</span>}
                  </div>
                </div>
              )}
            </div>

            {/* Vehicle, Driver, and Route Selection */}
            {selectedTemplate && (
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="vehicle-select">Vehicle *</Label>
                  <Select value={selectedVehicleId} onValueChange={setSelectedVehicleId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a vehicle" />
                    </SelectTrigger>
                    <SelectContent>
                      {vehicles.map(vehicle => (
                        <SelectItem key={vehicle.id} value={vehicle.id}>
                          {vehicle.vehicle_id} {vehicle.make && vehicle.model && `(${vehicle.make} ${vehicle.model})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="driver-select">Driver *</Label>
                  <Select value={selectedDriverId} onValueChange={setSelectedDriverId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a driver" />
                    </SelectTrigger>
                    <SelectContent>
                      {drivers.map(driver => (
                        <SelectItem key={driver.id} value={driver.id}>
                          {driver.first_name} {driver.last_name} {driver.employee_id && `(${driver.employee_id})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="route-select">Route *</Label>
                  <Select value={selectedRoute} onValueChange={setSelectedRoute}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a route" />
                    </SelectTrigger>
                    <SelectContent>
                      {routes.map(route => (
                        <SelectItem key={route} value={route}>
                          {route}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Progress Summary */}
            {checklistItems.length > 0 && (
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">{completionPercentage}%</div>
                        <div className="text-xs text-gray-600">Complete</div>
                      </div>
                      <div className="flex items-center space-x-4 text-sm">
                        <div className="flex items-center space-x-1">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <span>{completedItems} completed</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <AlertTriangle className="w-4 h-4 text-red-600" />
                          <span>{issueItems} issues</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Clock className="w-4 h-4 text-gray-600" />
                          <span>{checklistItems.length - completedItems - issueItems} pending</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Checklist Items */}
            {checklistItems.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Checklist Items</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {checklistItems.map((item) => (
                    <div key={item.id} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <span className="font-medium text-gray-900">{item.category}:</span>
                            <span className="text-gray-700">{item.item}</span>
                            {item.isRequired && (
                              <Badge variant="secondary">Required</Badge>
                            )}
                            <Badge className={getPriorityColor(item.priority)}>
                              {item.priority}
                            </Badge>
                          </div>
                        </div>
                        <Badge className={getStatusColor(item.status)}>
                          {item.status}
                        </Badge>
                      </div>

                      <div className="flex items-start space-x-3">
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant={item.status === 'completed' ? 'default' : 'outline'}
                            onClick={() => updateItemStatus(item.id, 'completed')}
                            className="flex items-center space-x-1"
                          >
                            <CheckSquare className="w-4 h-4" />
                            <span>Pass</span>
                          </Button>
                          <Button
                            size="sm"
                            variant={item.status === 'issue' ? 'destructive' : 'outline'}
                            onClick={() => updateItemStatus(item.id, 'issue')}
                            className="flex items-center space-x-1"
                          >
                            <AlertTriangle className="w-4 h-4" />
                            <span>Issue</span>
                          </Button>
                          <Button
                            size="sm"
                            variant={item.status === 'pending' ? 'secondary' : 'outline'}
                            onClick={() => updateItemStatus(item.id, 'pending')}
                            className="flex items-center space-x-1"
                          >
                            <Clock className="w-4 h-4" />
                            <span>Pending</span>
                          </Button>
                        </div>
                        <div className="flex-1">
                          <Textarea
                            placeholder="Add notes (required for issues)"
                            value={item.notes}
                            onChange={(e) => updateItemNotes(item.id, e.target.value)}
                            rows={2}
                            className="text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t">
            <Button variant="outline" onClick={() => { resetForm(); onClose(); }}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={!canSubmit || loading}
            >
              <Send className="w-4 h-4 mr-2" />
              Submit Checklist
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <CreateTemplateModal
        isOpen={showCreateTemplate}
        onClose={() => setShowCreateTemplate(false)}
        onCreateTemplate={handleCreateTemplate}
      />
    </>
  );
};
