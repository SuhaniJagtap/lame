import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Settings, Save } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface PasswordPoliciesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const PasswordPoliciesModal = ({ open, onOpenChange }: PasswordPoliciesModalProps) => {
  const { customAuth } = useAuth();
  const [loading, setLoading] = useState(false);
  const [policies, setPolicies] = useState({
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    preventPasswordReuse: true,
    passwordExpiryDays: 90,
    maxLoginAttempts: 5,
    lockoutDuration: 30
  });

  useEffect(() => {
    if (open) {
      loadSettings();
    }
  }, [open]);

  const loadSettings = async () => {
    try {
      if (!customAuth.customSession?.sessionToken) return;

      const { data, error } = await supabase.rpc('get_system_settings', {
        session_token: customAuth.customSession.sessionToken
      });

      if (error) throw error;

      if (data) {
        const passwordSettings = data.find((s: any) => s.key === 'password_policies');
        if (passwordSettings && typeof passwordSettings.value === 'object') {
          setPolicies({ ...policies, ...(passwordSettings.value as object) });
        }
      }
    } catch (error: any) {
      console.error('Error loading password policies:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      if (!customAuth.customSession?.sessionToken) {
        toast.error('No active session found');
        return;
      }

      const { error } = await supabase.rpc('upsert_system_setting', {
        session_token: customAuth.customSession.sessionToken,
        setting_key: 'password_policies',
        setting_value: policies
      });

      if (error) throw error;

      toast.success('Password policies updated successfully');
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl h-[85vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Password Policies
          </DialogTitle>
          <DialogDescription>
            Configure password requirements and security policies
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 -mx-6 px-6 mt-4">
          <div className="space-y-6 pb-4">
          {/* Password Complexity */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Password Complexity</h3>
            
            <div className="space-y-2">
              <Label htmlFor="minLength">Minimum Length</Label>
              <Input
                id="minLength"
                type="number"
                value={policies.minLength}
                onChange={(e) => setPolicies({ ...policies, minLength: parseInt(e.target.value) })}
                min={6}
                max={32}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="requireUppercase">Require Uppercase Letters</Label>
              <Switch
                id="requireUppercase"
                checked={policies.requireUppercase}
                onCheckedChange={(checked) => setPolicies({ ...policies, requireUppercase: checked })}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="requireLowercase">Require Lowercase Letters</Label>
              <Switch
                id="requireLowercase"
                checked={policies.requireLowercase}
                onCheckedChange={(checked) => setPolicies({ ...policies, requireLowercase: checked })}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="requireNumbers">Require Numbers</Label>
              <Switch
                id="requireNumbers"
                checked={policies.requireNumbers}
                onCheckedChange={(checked) => setPolicies({ ...policies, requireNumbers: checked })}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="requireSpecialChars">Require Special Characters</Label>
              <Switch
                id="requireSpecialChars"
                checked={policies.requireSpecialChars}
                onCheckedChange={(checked) => setPolicies({ ...policies, requireSpecialChars: checked })}
              />
            </div>
          </div>

          {/* Security Policies */}
          <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold text-sm">Security Policies</h3>

            <div className="flex items-center justify-between">
              <Label htmlFor="preventPasswordReuse">Prevent Password Reuse</Label>
              <Switch
                id="preventPasswordReuse"
                checked={policies.preventPasswordReuse}
                onCheckedChange={(checked) => setPolicies({ ...policies, preventPasswordReuse: checked })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="passwordExpiryDays">Password Expiry (days)</Label>
              <Input
                id="passwordExpiryDays"
                type="number"
                value={policies.passwordExpiryDays}
                onChange={(e) => setPolicies({ ...policies, passwordExpiryDays: parseInt(e.target.value) })}
                min={0}
                max={365}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxLoginAttempts">Max Login Attempts</Label>
              <Input
                id="maxLoginAttempts"
                type="number"
                value={policies.maxLoginAttempts}
                onChange={(e) => setPolicies({ ...policies, maxLoginAttempts: parseInt(e.target.value) })}
                min={3}
                max={10}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lockoutDuration">Account Lockout Duration (minutes)</Label>
              <Input
                id="lockoutDuration"
                type="number"
                value={policies.lockoutDuration}
                onChange={(e) => setPolicies({ ...policies, lockoutDuration: parseInt(e.target.value) })}
                min={5}
                max={1440}
              />
            </div>
          </div>

            <Button onClick={handleSave} className="w-full" disabled={loading}>
              <Save className="w-4 h-4 mr-2" />
              {loading ? 'Saving...' : 'Save Password Policies'}
            </Button>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
