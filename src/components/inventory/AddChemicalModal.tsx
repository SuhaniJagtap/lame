
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChemicalInventory } from '@/hooks/useInventory';

interface AddChemicalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (data: Omit<ChemicalInventory, 'id' | 'created_at' | 'updated_at'>) => void;
}

export const AddChemicalModal: React.FC<AddChemicalModalProps> = ({
  isOpen,
  onClose,
  onAdd
}) => {
  const [formData, setFormData] = useState({
    name: '',
    chemical_formula: '',
    batch_number: '',
    quantity: 0,
    unit: 'Liters',
    location: '',
    expiry_date: '',
    status: 'In Stock' as const,
    hazard_class: '',
    temperature: '',
    supplier: '',
    min_threshold: 0,
    cost_per_unit: 0
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd(formData);
    onClose();
    setFormData({
      name: '',
      chemical_formula: '',
      batch_number: '',
      quantity: 0,
      unit: 'Liters',
      location: '',
      expiry_date: '',
      status: 'In Stock',
      hazard_class: '',
      temperature: '',
      supplier: '',
      min_threshold: 0,
      cost_per_unit: 0
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add New Chemical</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Chemical Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="chemical_formula">Chemical Formula</Label>
              <Input
                id="chemical_formula"
                value={formData.chemical_formula}
                onChange={(e) => setFormData(prev => ({ ...prev, chemical_formula: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="batch_number">Batch Number</Label>
              <Input
                id="batch_number"
                value={formData.batch_number}
                onChange={(e) => setFormData(prev => ({ ...prev, batch_number: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="supplier">Supplier</Label>
              <Input
                id="supplier"
                value={formData.supplier}
                onChange={(e) => setFormData(prev => ({ ...prev, supplier: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                value={formData.quantity}
                onChange={(e) => setFormData(prev => ({ ...prev, quantity: Number(e.target.value) }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="unit">Unit</Label>
              <Select value={formData.unit} onValueChange={(value) => setFormData(prev => ({ ...prev, unit: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Liters">Liters</SelectItem>
                  <SelectItem value="Kg">Kg</SelectItem>
                  <SelectItem value="Gallons">Gallons</SelectItem>
                  <SelectItem value="Tonnes">Tonnes</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="expiry_date">Expiry Date</Label>
              <Input
                id="expiry_date"
                type="date"
                value={formData.expiry_date}
                onChange={(e) => setFormData(prev => ({ ...prev, expiry_date: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="hazard_class">Hazard Class</Label>
              <Input
                id="hazard_class"
                value={formData.hazard_class}
                onChange={(e) => setFormData(prev => ({ ...prev, hazard_class: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="temperature">Temperature</Label>
              <Input
                id="temperature"
                value={formData.temperature}
                onChange={(e) => setFormData(prev => ({ ...prev, temperature: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="min_threshold">Minimum Threshold</Label>
              <Input
                id="min_threshold"
                type="number"
                value={formData.min_threshold}
                onChange={(e) => setFormData(prev => ({ ...prev, min_threshold: Number(e.target.value) }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="cost_per_unit">Cost Per Unit</Label>
              <Input
                id="cost_per_unit"
                type="number"
                step="0.01"
                value={formData.cost_per_unit}
                onChange={(e) => setFormData(prev => ({ ...prev, cost_per_unit: Number(e.target.value) }))}
                required
              />
            </div>
          </div>
          <div className="flex space-x-2 justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              Add Chemical
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
