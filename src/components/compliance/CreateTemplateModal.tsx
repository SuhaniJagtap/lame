
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Save } from 'lucide-react';
import { ChecklistTemplate } from '@/types/checklist';
import { toast } from 'sonner';

interface CreateTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateTemplate: (template: Omit<ChecklistTemplate, 'id'>) => void;
}

interface TemplateItem {
  category: string;
  item: string;
  isRequired: boolean;
  priority: 'high' | 'medium' | 'low';
}

export const CreateTemplateModal: React.FC<CreateTemplateModalProps> = ({
  isOpen,
  onClose,
  onCreateTemplate
}) => {
  const [templateName, setTemplateName] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [items, setItems] = useState<TemplateItem[]>([
    {
      category: 'Safety',
      item: 'Emergency equipment verification',
      isRequired: true,
      priority: 'high'
    }
  ]);

  const addNewItem = () => {
    setItems([...items, {
      category: '',
      item: '',
      isRequired: true,
      priority: 'medium'
    }]);
  };

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    } else {
      toast.error('Template must have at least one item');
    }
  };

  const updateItem = (index: number, field: keyof TemplateItem, value: any) => {
    const updatedItems = [...items];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    setItems(updatedItems);
  };

  const handleCreateTemplate = () => {
    if (!templateName.trim()) {
      toast.error('Template name is required');
      return;
    }

    if (!templateDescription.trim()) {
      toast.error('Template description is required');
      return;
    }

    // Validate all items
    const invalidItems = items.filter(item => !item.category.trim() || !item.item.trim());
    if (invalidItems.length > 0) {
      toast.error('All items must have a category and description');
      return;
    }

    const newTemplate: Omit<ChecklistTemplate, 'id'> = {
      name: templateName.trim(),
      description: templateDescription.trim(),
      vehicleType: vehicleType.trim() || undefined,
      items: items.map(item => ({
        category: item.category.trim(),
        item: item.item.trim(),
        isRequired: item.isRequired,
        priority: item.priority
      }))
    };

    onCreateTemplate(newTemplate);
    resetForm();
    onClose();
    toast.success('Template created successfully!');
  };

  const resetForm = () => {
    setTemplateName('');
    setTemplateDescription('');
    setVehicleType('');
    setItems([{
      category: 'Safety',
      item: 'Emergency equipment verification',
      isRequired: true,
      priority: 'high'
    }]);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Checklist Template</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Template Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="template-name">Template Name *</Label>
              <Input
                id="template-name"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="e.g., Bus Safety Inspection"
              />
            </div>
            <div>
              <Label htmlFor="vehicle-type">Vehicle Type (Optional)</Label>
              <Input
                id="vehicle-type"
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                placeholder="e.g., bus, truck, van"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="template-description">Description *</Label>
            <Textarea
              id="template-description"
              value={templateDescription}
              onChange={(e) => setTemplateDescription(e.target.value)}
              placeholder="Describe what this template is used for..."
              rows={3}
            />
          </div>

          {/* Template Items */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Checklist Items ({items.length})</CardTitle>
              <Button onClick={addNewItem} size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Add Item
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {items.map((item, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-sm font-medium text-gray-600">Item {index + 1}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => removeItem(index)}
                      disabled={items.length === 1}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-3">
                    <div>
                      <Label>Category *</Label>
                      <Input
                        value={item.category}
                        onChange={(e) => updateItem(index, 'category', e.target.value)}
                        placeholder="e.g., Safety, Engine, Brakes"
                      />
                    </div>
                    <div>
                      <Label>Priority</Label>
                      <Select
                        value={item.priority}
                        onValueChange={(value: 'high' | 'medium' | 'low') => 
                          updateItem(index, 'priority', value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="low">Low</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="mb-3">
                    <Label>Item Description *</Label>
                    <Input
                      value={item.item}
                      onChange={(e) => updateItem(index, 'item', e.target.value)}
                      placeholder="e.g., Check tire condition and pressure"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id={`required-${index}`}
                        checked={item.isRequired}
                        onChange={(e) => updateItem(index, 'isRequired', e.target.checked)}
                        className="rounded"
                      />
                      <Label htmlFor={`required-${index}`}>Required item</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className={getPriorityColor(item.priority)}>
                        {item.priority}
                      </Badge>
                      {item.isRequired && (
                        <Badge variant="secondary">Required</Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="outline" onClick={() => { resetForm(); onClose(); }}>
            Cancel
          </Button>
          <Button onClick={handleCreateTemplate}>
            <Save className="w-4 h-4 mr-2" />
            Create Template
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
