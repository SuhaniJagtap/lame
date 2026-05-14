
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Trash2, Edit, Upload, FileText } from 'lucide-react';
import { ChecklistTemplate, ChecklistItem } from '@/types/checklist';

interface ChecklistUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (checklistData: any) => void;
}

export const ChecklistUploadModal: React.FC<ChecklistUploadModalProps> = ({
  isOpen,
  onClose,
  onUpload
}) => {
  const [activeTab, setActiveTab] = useState('upload');
  const [uploadMethod, setUploadMethod] = useState<'file' | 'manual'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  // Manual checklist creation state
  const [checklistName, setChecklistName] = useState('');
  const [checklistDescription, setChecklistDescription] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [checklistItems, setChecklistItems] = useState<Omit<ChecklistItem, 'id' | 'status' | 'notes' | 'lastUpdated' | 'updatedBy'>[]>([]);
  
  // Current item being edited
  const [currentItem, setCurrentItem] = useState({
    category: '',
    item: '',
    isRequired: false,
    priority: 'medium' as 'high' | 'medium' | 'low'
  });

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleAddItem = () => {
    if (currentItem.category && currentItem.item) {
      setChecklistItems([...checklistItems, { ...currentItem }]);
      setCurrentItem({
        category: '',
        item: '',
        isRequired: false,
        priority: 'medium'
      });
    }
  };

  const handleRemoveItem = (index: number) => {
    setChecklistItems(checklistItems.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    if (uploadMethod === 'file' && selectedFile) {
      // Handle file upload
      onUpload({
        type: 'file',
        file: selectedFile
      });
    } else if (uploadMethod === 'manual' && checklistName && checklistItems.length > 0) {
      // Handle manual checklist creation
      const template: Omit<ChecklistTemplate, 'id'> = {
        name: checklistName,
        description: checklistDescription,
        vehicleType: vehicleType || undefined,
        items: checklistItems
      };
      
      onUpload({
        type: 'manual',
        template
      });
    }
    
    // Reset form
    resetForm();
    onClose();
  };

  const resetForm = () => {
    setSelectedFile(null);
    setChecklistName('');
    setChecklistDescription('');
    setVehicleType('');
    setChecklistItems([]);
    setCurrentItem({
      category: '',
      item: '',
      isRequired: false,
      priority: 'medium'
    });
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
          <DialogTitle>Upload Safety Checklist</DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="upload">Upload Checklist</TabsTrigger>
            <TabsTrigger value="create">Create Template</TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="space-y-6">
            <div className="space-y-4">
              <div>
                <Label className="text-base font-medium">Upload Method</Label>
                <Select value={uploadMethod} onValueChange={(value: 'file' | 'manual') => setUploadMethod(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="file">Upload from File</SelectItem>
                    <SelectItem value="manual">Create Manually</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {uploadMethod === 'file' && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="checklist-file">Select Checklist File</Label>
                    <Input
                      id="checklist-file"
                      type="file"
                      accept=".json,.csv,.xlsx,.xls"
                      onChange={handleFileUpload}
                      className="mt-1"
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      Supported formats: JSON, CSV, Excel (.xlsx, .xls)
                    </p>
                  </div>

                  {selectedFile && (
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <FileText className="w-5 h-5 text-blue-600" />
                        <span className="font-medium">{selectedFile.name}</span>
                        <span className="text-sm text-gray-500">
                          ({(selectedFile.size / 1024).toFixed(1)} KB)
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {uploadMethod === 'manual' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="checklist-name">Checklist Name *</Label>
                      <Input
                        id="checklist-name"
                        value={checklistName}
                        onChange={(e) => setChecklistName(e.target.value)}
                        placeholder="e.g., Daily Safety Inspection"
                      />
                    </div>
                    <div>
                      <Label htmlFor="vehicle-type">Vehicle Type</Label>
                      <Select value={vehicleType} onValueChange={setVehicleType}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select vehicle type (optional)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="truck">Truck</SelectItem>
                          <SelectItem value="tanker">Tanker</SelectItem>
                          <SelectItem value="van">Van</SelectItem>
                          <SelectItem value="bus">Bus</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="checklist-description">Description</Label>
                    <Textarea
                      id="checklist-description"
                      value={checklistDescription}
                      onChange={(e) => setChecklistDescription(e.target.value)}
                      placeholder="Brief description of this checklist"
                      rows={3}
                    />
                  </div>

                  {/* Add Items Section */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Add Checklist Items</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="item-category">Category</Label>
                          <Input
                            id="item-category"
                            value={currentItem.category}
                            onChange={(e) => setCurrentItem({ ...currentItem, category: e.target.value })}
                            placeholder="e.g., Brakes, Lights, Engine"
                          />
                        </div>
                        <div>
                          <Label htmlFor="item-description">Item Description</Label>
                          <Input
                            id="item-description"
                            value={currentItem.item}
                            onChange={(e) => setCurrentItem({ ...currentItem, item: e.target.value })}
                            placeholder="e.g., Check brake fluid level"
                          />
                        </div>
                      </div>

                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id="item-required"
                            checked={currentItem.isRequired}
                            onChange={(e) => setCurrentItem({ ...currentItem, isRequired: e.target.checked })}
                            className="rounded"
                          />
                          <Label htmlFor="item-required">Required</Label>
                        </div>

                        <div>
                          <Label htmlFor="item-priority">Priority</Label>
                          <Select 
                            value={currentItem.priority} 
                            onValueChange={(value: 'high' | 'medium' | 'low') => 
                              setCurrentItem({ ...currentItem, priority: value })
                            }
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="high">High</SelectItem>
                              <SelectItem value="medium">Medium</SelectItem>
                              <SelectItem value="low">Low</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <Button onClick={handleAddItem} disabled={!currentItem.category || !currentItem.item}>
                          <Plus className="w-4 h-4 mr-1" />
                          Add Item
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Items List */}
                  {checklistItems.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Checklist Items ({checklistItems.length})</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {checklistItems.map((item, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                              <div className="flex-1">
                                <div className="flex items-center space-x-2">
                                  <span className="font-medium">{item.category}:</span>
                                  <span>{item.item}</span>
                                  {item.isRequired && (
                                    <Badge variant="secondary">Required</Badge>
                                  )}
                                  <Badge className={getPriorityColor(item.priority)}>
                                    {item.priority}
                                  </Badge>
                                </div>
                              </div>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRemoveItem(index)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="create" className="space-y-6">
            <div className="text-center py-8">
              <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Create Custom Template</h3>
              <p className="text-gray-600 mb-4">Build a reusable checklist template for your fleet</p>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Create New Template
              </Button>
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={
              (uploadMethod === 'file' && !selectedFile) ||
              (uploadMethod === 'manual' && (!checklistName || checklistItems.length === 0))
            }
          >
            <Upload className="w-4 h-4 mr-2" />
            Upload Checklist
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
