
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ChemicalInventory } from '@/hooks/useInventory';

interface UpdateStockModalProps {
  isOpen: boolean;
  onClose: () => void;
  chemical: ChemicalInventory | null;
  onUpdate: (id: string, newQuantity: number) => void;
}

export const UpdateStockModal: React.FC<UpdateStockModalProps> = ({
  isOpen,
  onClose,
  chemical,
  onUpdate
}) => {
  const [newQuantity, setNewQuantity] = useState(chemical?.quantity || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (chemical) {
      onUpdate(chemical.id, newQuantity);
      onClose();
    }
  };

  if (!chemical) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Stock - {chemical.name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Current Stock</Label>
            <p className="text-sm text-gray-600">
              {chemical.quantity} {chemical.unit}
            </p>
          </div>
          <div>
            <Label htmlFor="newQuantity">New Quantity</Label>
            <Input
              id="newQuantity"
              type="number"
              value={newQuantity}
              onChange={(e) => setNewQuantity(Number(e.target.value))}
              required
            />
          </div>
          <div className="flex space-x-2 justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              Update Stock
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
