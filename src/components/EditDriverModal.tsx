
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle, Edit } from 'lucide-react';
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';
import { DriverForm } from '@/components/forms/DriverForm';
import { useAuth } from '@/contexts/AuthContext';
import { driverSchema, flattenZodErrors } from '@/lib/validation/schemas';

interface Driver {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  employee_id: string | null;
  license_number: string | null;
  license_expiry_date: string | null;
  hire_date: string | null;
  status: string;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
}

interface EditDriverModalProps {
  isOpen: boolean;
  onClose: () => void;
  driver: Driver | null;
  onDriverUpdated: () => void;
}

export const EditDriverModal: React.FC<EditDriverModalProps> = ({
  isOpen,
  onClose,
  driver,
  onDriverUpdated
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

  // Populate form data when driver changes
  useEffect(() => {
    if (driver) {
      setFormData({
        firstName: driver.first_name || '',
        lastName: driver.last_name || '',
        email: driver.email || '',
        phone: driver.phone || '',
        employeeId: driver.employee_id || '',
        licenseNumber: driver.license_number || '',
        licenseExpiryDate: driver.license_expiry_date || '',
        hireDate: driver.hire_date || '',
        status: driver.status || 'active',
        emergencyContactName: driver.emergency_contact_name || '',
        emergencyContactPhone: driver.emergency_contact_phone || ''
      });
    }
  }, [driver]);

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
    
    if (!validateForm() || !driver) {
      toast.error('Please fix the errors in the form');
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await rpc('update_driver', {
        session_token: customSession?.sessionToken ?? '',
        driver_id: driver.id,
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
        console.error('Error updating driver:', error);
        toast.error('Failed to update driver. Please try again.');
        return;
      }

      setIsSubmitted(true);
      toast.success('Driver updated successfully!');
      
      setTimeout(() => {
        setIsSubmitted(false);
        onDriverUpdated();
        onClose();
      }, 2000);
    } catch (error) {
      console.error('Unexpected error:', error);
      toast.error('An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setIsSubmitted(false);
      setErrors({});
      onClose();
    }
  };

  if (!driver) {
    return null;
  }

  if (isSubmitted) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <div className="text-center py-6">
            <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Driver Updated Successfully!</h3>
            <p className="text-gray-600">The driver information has been updated.</p>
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
            <Edit className="w-6 h-6" />
            <span>Edit Driver</span>
          </DialogTitle>
          <p className="text-sm text-gray-600 mt-1">
            Update the driver information below. Fields marked with * are required.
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
              {isSubmitting ? 'Updating Driver...' : 'Update Driver'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
