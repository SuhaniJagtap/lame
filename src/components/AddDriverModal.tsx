
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle, UserPlus } from 'lucide-react';
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';
import { DriverForm } from '@/components/forms/DriverForm';
import { useAuth } from '@/contexts/AuthContext';
import { driverSchema, flattenZodErrors } from '@/lib/validation/schemas';

interface AddDriverModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDriverAdded: () => void;
}

export const AddDriverModal: React.FC<AddDriverModalProps> = ({
  isOpen,
  onClose,
  onDriverAdded
}) => {
  const { customAuth } = useAuth();
  const customSession = customAuth.customSession;
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    employeeId: '',
    licenseNumber: '',
    licenseExpiryDate: '',
    hireDate: '',
    status: 'active',
    emergencyContactName: '',
    emergencyContactPhone: ''
  });
  
  const [errors, setErrors] = useState<Partial<Record<keyof typeof formData, string>>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = () => {
    const result = driverSchema.safeParse(formData);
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
      if (!customSession?.sessionToken) {
        toast.error('Authentication required');
        return;
      }
      const { error } = await rpc('create_driver', {
        session_token: customSession.sessionToken,
        input_data: {
          first_name: formData.firstName,
          last_name: formData.lastName,
          email: formData.email || null,
          phone: formData.phone,
          employee_id: formData.employeeId || null,
          license_number: formData.licenseNumber || null,
          license_expiry_date: formData.licenseExpiryDate || null,
          hire_date: formData.hireDate || null,
          status: formData.status,
          emergency_contact_name: formData.emergencyContactName || null,
          emergency_contact_phone: formData.emergencyContactPhone || null,
        } as unknown as never,
      });

      if (error) {
        console.error('Error adding driver:', error);
        toast.error('Failed to add driver. Please try again.');
        return;
      }

      setIsSubmitted(true);
      toast.success('Driver added successfully!');
      
      setTimeout(() => {
        setIsSubmitted(false);
        resetForm();
        onDriverAdded();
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
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      employeeId: '',
      licenseNumber: '',
      licenseExpiryDate: '',
      hireDate: '',
      status: 'active',
      emergencyContactName: '',
      emergencyContactPhone: ''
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
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Driver Added Successfully!</h3>
            <p className="text-gray-600">The new driver has been added to your team.</p>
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
            <UserPlus className="w-6 h-6" />
            <span>Add New Driver</span>
          </DialogTitle>
          <p className="text-sm text-gray-600 mt-1">
            Fill in the driver information below. Fields marked with * are required.
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DriverForm
            formData={formData}
            onChange={handleFieldChange}
            errors={errors}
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
              {isSubmitting ? 'Adding Driver...' : 'Add Driver'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
