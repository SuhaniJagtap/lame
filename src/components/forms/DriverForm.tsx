
import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface DriverFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  employeeId: string;
  licenseNumber: string;
  licenseExpiryDate: string;
  hireDate: string;
  status: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
}

interface DriverFormProps {
  formData: DriverFormData;
  onChange: (field: keyof DriverFormData, value: string) => void;
  errors: Partial<Record<keyof DriverFormData, string>>;
}

export const DriverForm: React.FC<DriverFormProps> = ({ formData, onChange, errors }) => {
  return (
    <div className="space-y-6">
      {/* Basic Information */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Basic Information</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="firstName" className="text-sm font-medium">
              First Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="firstName"
              placeholder="Enter first name"
              value={formData.firstName}
              onChange={(e) => onChange('firstName', e.target.value)}
              className={errors.firstName ? 'border-red-500' : ''}
            />
            {errors.firstName && <p className="text-sm text-red-500">{errors.firstName}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="lastName" className="text-sm font-medium">
              Last Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="lastName"
              placeholder="Enter last name"
              value={formData.lastName}
              onChange={(e) => onChange('lastName', e.target.value)}
              className={errors.lastName ? 'border-red-500' : ''}
            />
            {errors.lastName && <p className="text-sm text-red-500">{errors.lastName}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="phone" className="text-sm font-medium">
              Phone Number <span className="text-red-500">*</span>
            </Label>
            <Input
              id="phone"
              placeholder="+91-9876543210"
              value={formData.phone}
              onChange={(e) => onChange('phone', e.target.value)}
              className={errors.phone ? 'border-red-500' : ''}
            />
            {errors.phone && <p className="text-sm text-red-500">{errors.phone}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm font-medium">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="driver@company.com"
              value={formData.email}
              onChange={(e) => onChange('email', e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Employment Details */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Employment Details</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="employeeId" className="text-sm font-medium">Employee ID</Label>
            <Input
              id="employeeId"
              placeholder="e.g., EMP001"
              value={formData.employeeId}
              onChange={(e) => onChange('employeeId', e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="status" className="text-sm font-medium">Status</Label>
            <Select value={formData.status} onValueChange={(value) => onChange('status', value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="hireDate" className="text-sm font-medium">Hire Date</Label>
          <Input
            id="hireDate"
            type="date"
            value={formData.hireDate}
            onChange={(e) => onChange('hireDate', e.target.value)}
          />
        </div>
      </div>

      {/* License Information */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">License Information</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="licenseNumber" className="text-sm font-medium">License Number</Label>
            <Input
              id="licenseNumber"
              placeholder="e.g., DL001234567"
              value={formData.licenseNumber}
              onChange={(e) => onChange('licenseNumber', e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="licenseExpiryDate" className="text-sm font-medium">License Expiry Date</Label>
            <Input
              id="licenseExpiryDate"
              type="date"
              value={formData.licenseExpiryDate}
              onChange={(e) => onChange('licenseExpiryDate', e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Emergency Contact */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Emergency Contact</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="emergencyContactName" className="text-sm font-medium">Contact Name</Label>
            <Input
              id="emergencyContactName"
              placeholder="Emergency contact name"
              value={formData.emergencyContactName}
              onChange={(e) => onChange('emergencyContactName', e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="emergencyContactPhone" className="text-sm font-medium">Contact Phone</Label>
            <Input
              id="emergencyContactPhone"
              placeholder="Emergency contact phone"
              value={formData.emergencyContactPhone}
              onChange={(e) => onChange('emergencyContactPhone', e.target.value)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
