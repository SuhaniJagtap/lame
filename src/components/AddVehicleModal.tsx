
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Truck, CheckCircle } from 'lucide-react';
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';
import { VehicleForm } from '@/components/forms/VehicleForm';
import { useAuth } from '@/contexts/AuthContext';
import { vehicleSchema, flattenZodErrors } from '@/lib/validation/schemas';

interface AddVehicleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVehicleAdded: () => void;
  drivers: Array<{ id: string; first_name: string; last_name: string }>;
}

export const AddVehicleModal: React.FC<AddVehicleModalProps> = ({
  isOpen,
  onClose,
  onVehicleAdded,
  drivers
}) => {
  const { userProfile, customAuth, refreshProfile } = useAuth();
  const customSession = customAuth.customSession;
  
  const [formData, setFormData] = useState({
    vehicleId: '',
    make: '',
    model: '',
    year: '',
    licensePlate: '',
    vin: '',
    fuelType: 'diesel',
    capacityKg: '',
    status: 'available',
    currentLocation: '',
    driverId: 'none'
  });

  const [errors, setErrors] = useState<Partial<Record<keyof typeof formData, string>>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = () => {
    const result = vehicleSchema.safeParse(formData);
    if (result.success) {
      setErrors({});
      return true;
    }
    setErrors(flattenZodErrors(result.error));
    return false;
  };

  const handleFieldChange = (field: keyof typeof formData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    setIsSubmitting(true);

    try {
      console.log('Starting vehicle submission...');
      console.log('Current user profile:', userProfile);

      // Ensure user profile exists before submitting
      if (!userProfile) {
        console.log('No user profile found, creating profile...');
        await refreshProfile();
        
        // Wait a moment for profile creation
        await new Promise(resolve => setTimeout(resolve, 1000));
        console.log('Profile refresh completed');
      }

      console.log('Inserting vehicle with data:', {
        vehicle_id: formData.vehicleId,
        make: formData.make,
        model: formData.model,
        year: formData.year ? parseInt(formData.year) : null,
        license_plate: formData.licensePlate,
        vin: formData.vin,
        fuel_type: formData.fuelType,
        capacity_kg: formData.capacityKg ? parseInt(formData.capacityKg) : null,
        status: formData.status,
        current_location: formData.currentLocation,
        driver_id: formData.driverId === 'none' ? null : formData.driverId
      });

      if (!customSession?.sessionToken) {
        toast.error('Authentication required');
        return;
      }
      const { error } = await rpc('create_vehicle', {
        session_token: customSession.sessionToken,
        input_data: {
          vehicle_id: formData.vehicleId,
          make: formData.make,
          model: formData.model,
          year: formData.year ? parseInt(formData.year) : null,
          license_plate: formData.licensePlate,
          vin: formData.vin,
          fuel_type: formData.fuelType,
          capacity_kg: formData.capacityKg ? parseInt(formData.capacityKg) : null,
          status: formData.status,
          current_location: formData.currentLocation,
          driver_id: formData.driverId === 'none' ? null : formData.driverId,
        } as unknown as never,
      });

      if (error) {
        console.error('Error adding vehicle:', error);
        console.error('Error details:', error.message, error.details, error.hint);
        toast.error(`Failed to add vehicle: ${error.message}`);
        return;
      }

      console.log('Vehicle added successfully');
      setIsSubmitted(true);
      toast.success('Vehicle added successfully!');
      
      setTimeout(() => {
        setIsSubmitted(false);
        resetForm();
        onVehicleAdded();
        onClose();
      }, 2000);
    } catch (error) {
      console.error('Unexpected error:', error);
      toast.error('An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      vehicleId: '',
      make: '',
      model: '',
      year: '',
      licensePlate: '',
      vin: '',
      fuelType: 'diesel',
      capacityKg: '',
      status: 'available',
      currentLocation: '',
      driverId: 'none'
    });
    setErrors({});
  };

  const handleClose = () => {
    if (!isSubmitting) {
      resetForm();
      setIsSubmitted(false);
      onClose();
    }
  };

  if (isSubmitted) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <div className="text-center py-6">
            <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Vehicle Added Successfully!</h3>
            <p className="text-gray-600">The new vehicle has been added to your fleet.</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-4">
          <DialogTitle className="flex items-center space-x-2 text-xl">
            <Truck className="w-6 h-6" />
            <span>Add New Vehicle</span>
          </DialogTitle>
          <p className="text-sm text-gray-600 mt-1">
            Fill in the vehicle information below. Fields marked with * are required.
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <VehicleForm
            formData={formData}
            onChange={handleFieldChange}
            errors={errors}
            drivers={drivers}
          />

          <div className="flex space-x-3 pt-6 border-t">
            <Button 
              type="button" 
              variant="outline" 
              onClick={handleClose} 
              className="flex-1" 
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isSubmitting} 
              className="flex-1"
            >
              {isSubmitting ? 'Adding Vehicle...' : 'Add Vehicle'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
