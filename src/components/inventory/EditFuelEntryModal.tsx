import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Fuel, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface EditFuelEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  fuelEntry: any;
  onUpdate: (id: string, data: any) => Promise<void>;
}

export const EditFuelEntryModal: React.FC<EditFuelEntryModalProps> = ({
  isOpen,
  onClose,
  fuelEntry,
  onUpdate
}) => {
  const [formData, setFormData] = useState({
    fuel_quantity_liters: 0,
    fuel_price_per_liter: 0,
    fueling_date: '',
    odometer_reading: '',
    notes: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (fuelEntry) {
      setFormData({
        fuel_quantity_liters: fuelEntry.fuel_quantity_liters || 0,
        fuel_price_per_liter: fuelEntry.fuel_price_per_liter || 0,
        fueling_date: fuelEntry.fueling_date ? new Date(fuelEntry.fueling_date).toISOString().split('T')[0] : '',
        odometer_reading: fuelEntry.odometer_reading || '',
        notes: fuelEntry.notes || ''
      });
    }
  }, [fuelEntry]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fuelEntry) return;

    if (formData.fuel_quantity_liters <= 0) {
      toast.error('Fuel quantity must be greater than 0');
      return;
    }

    if (formData.fuel_price_per_liter <= 0) {
      toast.error('Fuel price must be greater than 0');
      return;
    }

    setLoading(true);
    try {
      await onUpdate(fuelEntry.id, {
        ...formData,
        fuel_quantity_liters: parseFloat(formData.fuel_quantity_liters.toString()),
        fuel_price_per_liter: parseFloat(formData.fuel_price_per_liter.toString()),
        odometer_reading: formData.odometer_reading ? parseFloat(formData.odometer_reading.toString()) : null
      });
      
      toast.success('Fuel entry updated successfully!');
      onClose();
    } catch (error) {
      toast.error('Failed to update fuel entry. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const totalCost = (formData.fuel_quantity_liters * formData.fuel_price_per_liter).toFixed(2);

  if (!fuelEntry) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Fuel className="w-5 h-5" />
            <span>Edit Fuel Entry</span>
          </DialogTitle>
          <DialogDescription>
            Update fuel consumption and cost details for this entry
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="fuel_quantity_liters">Fuel Quantity (Liters)</Label>
              <Input
                id="fuel_quantity_liters"
                type="number"
                step="0.1"
                min="0.1"
                value={formData.fuel_quantity_liters}
                onChange={(e) => handleChange('fuel_quantity_liters', e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="fuel_price_per_liter">Price per Liter (₹)</Label>
              <Input
                id="fuel_price_per_liter"
                type="number"
                step="0.01"
                min="0.01"
                value={formData.fuel_price_per_liter}
                onChange={(e) => handleChange('fuel_price_per_liter', e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="fueling_date">Fueling Date</Label>
            <Input
              id="fueling_date"
              type="date"
              value={formData.fueling_date}
              onChange={(e) => handleChange('fueling_date', e.target.value)}
              required
            />
          </div>

          <div>
            <Label htmlFor="odometer_reading">Odometer Reading (km) - Optional</Label>
            <Input
              id="odometer_reading"
              type="number"
              step="1"
              min="0"
              value={formData.odometer_reading}
              onChange={(e) => handleChange('odometer_reading', e.target.value)}
              placeholder="Enter current odometer reading"
            />
          </div>

          <div>
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder="Add any additional notes about this fuel entry..."
              rows={3}
            />
          </div>

          {/* Total Cost Display */}
          <div className="p-3 bg-blue-50 rounded-lg">
            <div className="text-sm text-blue-700">Total Cost</div>
            <div className="text-2xl font-bold text-blue-600">₹{totalCost}</div>
          </div>

          <div className="flex space-x-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Updating...
                </>
              ) : (
                'Update Entry'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};