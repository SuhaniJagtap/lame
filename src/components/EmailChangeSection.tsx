
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Mail, AlertTriangle, Info } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const EmailChangeSection: React.FC = () => {
  const { user, userProfile } = useAuth();
  const [newEmail, setNewEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleEmailChange = async () => {
    if (!newEmail) {
      toast.error('Please enter a new email address');
      return;
    }

    if (newEmail === user?.email) {
      toast.error('New email must be different from current email');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      toast.error('Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        email: newEmail
      });

      if (error) throw error;

      toast.success('Email change initiated! Please check both your old and new email for verification instructions.');
      setNewEmail('');
    } catch (error: any) {
      console.error('Error changing email:', error);
      toast.error(`Failed to change email: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Mail className="w-5 h-5" />
          <span>Change Email Address</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start space-x-2 text-blue-700">
            <Info className="w-4 h-4 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium mb-1">Email Change Process:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>You'll receive verification emails at both addresses</li>
                <li>You must verify both old and new email addresses</li>
                <li>Your profile will be updated after verification</li>
                <li>You'll need to sign in again after the change</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Current Email</Label>
          <Input 
            value={user?.email || ''} 
            disabled 
            className="bg-gray-100"
          />
        </div>

        <div className="space-y-2">
          <Label>New Email Address</Label>
          <Input 
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="Enter your new email address"
          />
        </div>

        <Button 
          onClick={handleEmailChange}
          disabled={loading || !newEmail}
          className="flex items-center space-x-2"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Initiating Change...</span>
            </>
          ) : (
            <>
              <Mail className="w-4 h-4" />
              <span>Change Email</span>
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};
