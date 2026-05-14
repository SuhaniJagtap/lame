
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload } from 'lucide-react';
import { documentUploadSchema } from '@/lib/validation/schemas';
import { toast } from 'sonner';

interface DocumentUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (documentData: {
    type: string;
    chemical: string;
    vehicle: string;
    file: File;
    expiryDate: string;
  }) => Promise<void>;
}

export const DocumentUploadModal: React.FC<DocumentUploadModalProps> = ({
  isOpen,
  onClose,
  onUpload
}) => {
  const [formData, setFormData] = useState({
    type: '',
    chemical: '',
    vehicle: '',
    expiryDate: '',
    file: null as File | null
  });
  const [uploading, setUploading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = documentUploadSchema.safeParse({
      type: formData.type,
      chemical: formData.chemical,
      vehicle: formData.vehicle,
      expiryDate: formData.expiryDate,
      fileName: formData.file?.name ?? '',
      fileSize: formData.file?.size ?? 0,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Invalid input');
      return;
    }
    if (!formData.file) return;
    try {
      setUploading(true);
      await onUpload({
        type: formData.type,
        chemical: formData.chemical,
        vehicle: formData.vehicle,
        file: formData.file,
        expiryDate: formData.expiryDate,
      });
      setFormData({ type: '', chemical: '', vehicle: '', expiryDate: '', file: null });
      onClose();
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setFormData(prev => ({ ...prev, file }));
  };

  const handleClose = () => {
    if (!uploading) {
      setFormData({ type: '', chemical: '', vehicle: '', expiryDate: '', file: null });
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload Compliance Document</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="type">Document Type</Label>
            <Select 
              value={formData.type} 
              onValueChange={(value) => setFormData(prev => ({ ...prev, type: value }))}
              disabled={uploading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select document type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SDS Sheet">SDS Sheet</SelectItem>
                <SelectItem value="Transport License">Transport License</SelectItem>
                <SelectItem value="MSDS Document">MSDS Document</SelectItem>
                <SelectItem value="Vehicle Insurance">Vehicle Insurance</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="chemical">Chemical</Label>
            <Input
              id="chemical"
              value={formData.chemical}
              onChange={(e) => setFormData(prev => ({ ...prev, chemical: e.target.value }))}
              placeholder="Enter chemical name"
              disabled={uploading}
            />
          </div>

          <div>
            <Label htmlFor="vehicle">Vehicle ID</Label>
            <Input
              id="vehicle"
              value={formData.vehicle}
              onChange={(e) => setFormData(prev => ({ ...prev, vehicle: e.target.value }))}
              placeholder="Enter vehicle ID"
              disabled={uploading}
            />
          </div>

          <div>
            <Label htmlFor="expiryDate">Expiry Date</Label>
            <Input
              id="expiryDate"
              type="date"
              value={formData.expiryDate}
              onChange={(e) => setFormData(prev => ({ ...prev, expiryDate: e.target.value }))}
              disabled={uploading}
            />
          </div>

          <div>
            <Label htmlFor="file">Upload File</Label>
            <Input
              id="file"
              type="file"
              onChange={handleFileChange}
              accept=".pdf,.doc,.docx,.jpg,.png"
              disabled={uploading}
            />
          </div>

          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={handleClose} disabled={uploading}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={!formData.file || !formData.type || !formData.chemical || !formData.vehicle || !formData.expiryDate || uploading}
            >
              <Upload className="w-4 h-4 mr-2" />
              {uploading ? 'Uploading...' : 'Upload Document'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
