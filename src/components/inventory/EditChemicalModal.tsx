
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ChemicalInventory } from '@/hooks/useInventory';

interface EditChemicalModalProps {
  isOpen: boolean;
  onClose: () => void;
  chemical: ChemicalInventory | null;
  onUpdate: (id: string, data: Partial<ChemicalInventory>) => void;
}

export const EditChemicalModal: React.FC<EditChemicalModalProps> = ({
  isOpen,
  onClose,
  chemical,
  onUpdate
}) => {
  const [formData, setFormData] = useState({
    name: '',
    chemical_formula: '',
    batch_number: '',
    quantity: 0,
    unit: 'Liters',
    location: '',
    expiry_date: '',
    hazard_class: '',
    temperature: '',
    supplier: '',
    min_threshold: 0,
    cost_per_unit: 0
  });

  useEffect(() => {
    if (chemical) {
      setFormData({
        name: chemical.name,
        chemical_formula: chemical.chemical_formula || '',
        batch_number: chemical.batch_number,
        quantity: chemical.quantity,
        unit: chemical.unit,
        location: chemical.location,
        expiry_date: chemical.expiry_date,
        hazard_class: chemical.hazard_class,
        temperature: chemical.temperature || '',
        supplier: chemical.supplier,
        min_threshold: chemical.min_threshold,
        cost_per_unit: chemical.cost_per_unit
      });
    }
  }, [chemical]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (chemical) {
      onUpdate(chemical.id, formData);
      onClose();
    }
  };

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (!chemical) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Chemical - {chemical.name}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Chemical Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="chemical_formula">Chemical Formula</Label>
              <Input
                id="chemical_formula"
                value={formData.chemical_formula}
                onChange={(e) => handleInputChange('chemical_formula', e.target.value)}
                placeholder="e.g., H2SO4"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="batch_number">Batch Number *</Label>
              <Input
                id="batch_number"
                value={formData.batch_number}
                onChange={(e) => handleInputChange('batch_number', e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="supplier">Supplier *</Label>
              <Input
                id="supplier"
                value={formData.supplier}
                onChange={(e) => handleInputChange('supplier', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="quantity">Quantity *</Label>
              <Input
                id="quantity"
                type="number"
                min="0"
                step="0.01"
                value={formData.quantity}
                onChange={(e) => handleInputChange('quantity', parseFloat(e.target.value) || 0)}
                required
              />
            </div>
            <div>
              <Label htmlFor="unit">Unit *</Label>
              <Select value={formData.unit} onValueChange={(value) => handleInputChange('unit', value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Liters">Liters</SelectItem>
                  <SelectItem value="Kilograms">Kilograms</SelectItem>
                  <SelectItem value="Tons">Tons</SelectItem>
                  <SelectItem value="Gallons">Gallons</SelectItem>
                  <SelectItem value="Barrels">Barrels</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="min_threshold">Min Threshold *</Label>
              <Input
                id="min_threshold"
                type="number"
                min="0"
                step="0.01"
                value={formData.min_threshold}
                onChange={(e) => handleInputChange('min_threshold', parseFloat(e.target.value) || 0)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="location">Storage Location *</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => handleInputChange('location', e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="temperature">Storage Temperature</Label>
              <Input
                id="temperature"
                value={formData.temperature}
                onChange={(e) => handleInputChange('temperature', e.target.value)}
                placeholder="e.g., 20°C, Room Temperature"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="expiry_date">Expiry Date *</Label>
              <Input
                id="expiry_date"
                type="date"
                value={formData.expiry_date}
                onChange={(e) => handleInputChange('expiry_date', e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="cost_per_unit">Cost per Unit (₹) *</Label>
              <Input
                id="cost_per_unit"
                type="number"
                min="0"
                step="0.01"
                value={formData.cost_per_unit}
                onChange={(e) => handleInputChange('cost_per_unit', parseFloat(e.target.value) || 0)}
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="hazard_class">Hazard Classification *</Label>
            <Select value={formData.hazard_class} onValueChange={(value) => handleInputChange('hazard_class', value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Non-Hazardous">Non-Hazardous</SelectItem>
                <SelectItem value="Flammable">Flammable</SelectItem>
                <SelectItem value="Corrosive">Corrosive</SelectItem>
                <SelectItem value="Toxic">Toxic</SelectItem>
                <SelectItem value="Oxidizing">Oxidizing</SelectItem>
                <SelectItem value="Explosive">Explosive</SelectItem>
                <SelectItem value="Compressed Gas">Compressed Gas</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex space-x-2 justify-end pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              Update Chemical
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
