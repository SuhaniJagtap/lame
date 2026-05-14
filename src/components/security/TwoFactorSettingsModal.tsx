import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Lock, Smartphone, Mail, Save, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface TwoFactorSettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const TwoFactorSettingsModal = ({ open, onOpenChange }: TwoFactorSettingsModalProps) => {
  const { customAuth } = useAuth();
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState({
    enabled: false,
    requireForAdmins: true,
    requireForAllUsers: false,
    methods: {
      authenticatorApp: true,
      sms: false,
      email: true
    }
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
        const twoFactorSettings = data.find((s: any) => s.key === 'two_factor_settings');
        if (twoFactorSettings && typeof twoFactorSettings.value === 'object') {
          setSettings({ ...settings, ...(twoFactorSettings.value as object) });
        }
      }
    } catch (error: any) {
      console.error('Error loading 2FA settings:', error);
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
        setting_key: 'two_factor_settings',
        setting_value: settings
      });

      if (error) throw error;

      toast.success('2FA settings updated successfully');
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
            <Lock className="w-5 h-5" />
            Two-Factor Authentication Settings
          </DialogTitle>
          <DialogDescription>
            Configure 2FA requirements and available authentication methods
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 -mx-6 px-6 mt-4">
          <div className="space-y-6 pb-4">
          {/* Main 2FA Toggle */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-primary" />
                  <div>
                    <Label htmlFor="enable2FA" className="font-semibold">
                      Enable Two-Factor Authentication
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Require additional verification for user logins
                    </p>
                  </div>
                </div>
                <Switch
                  id="enable2FA"
                  checked={settings.enabled}
                  onCheckedChange={(checked) => setSettings({ ...settings, enabled: checked })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Enforcement Policies */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Enforcement Policies</h3>
            
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <Label htmlFor="requireForAdmins">Require for Administrators</Label>
                <p className="text-sm text-muted-foreground">
                  All admin users must enable 2FA
                </p>
              </div>
              <Switch
                id="requireForAdmins"
                checked={settings.requireForAdmins}
                onCheckedChange={(checked) => 
                  setSettings({ ...settings, requireForAdmins: checked })
                }
                disabled={!settings.enabled}
              />
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <Label htmlFor="requireForAllUsers">Require for All Users</Label>
                <p className="text-sm text-muted-foreground">
                  Enforce 2FA for every user in the system
                </p>
              </div>
              <Switch
                id="requireForAllUsers"
                checked={settings.requireForAllUsers}
                onCheckedChange={(checked) => 
                  setSettings({ ...settings, requireForAllUsers: checked })
                }
                disabled={!settings.enabled}
              />
            </div>
          </div>

          {/* Authentication Methods */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Available Methods</h3>
            
            <Card>
              <CardContent className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Smartphone className="w-5 h-5" />
                    <div>
                      <Label htmlFor="authenticatorApp">Authenticator App</Label>
                      <p className="text-sm text-muted-foreground">
                        Google Authenticator, Authy, etc.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="default">Recommended</Badge>
                    <Switch
                      id="authenticatorApp"
                      checked={settings.methods.authenticatorApp}
                      onCheckedChange={(checked) => 
                        setSettings({ 
                          ...settings, 
                          methods: { ...settings.methods, authenticatorApp: checked }
                        })
                      }
                      disabled={!settings.enabled}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="flex items-center gap-3">
                    <Smartphone className="w-5 h-5" />
                    <div>
                      <Label htmlFor="sms">SMS Verification</Label>
                      <p className="text-sm text-muted-foreground">
                        Send code via text message
                      </p>
                    </div>
                  </div>
                  <Switch
                    id="sms"
                    checked={settings.methods.sms}
                    onCheckedChange={(checked) => 
                      setSettings({ 
                        ...settings, 
                        methods: { ...settings.methods, sms: checked }
                      })
                    }
                    disabled={!settings.enabled}
                  />
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5" />
                    <div>
                      <Label htmlFor="email">Email Verification</Label>
                      <p className="text-sm text-muted-foreground">
                        Send code via email
                      </p>
                    </div>
                  </div>
                  <Switch
                    id="email"
                    checked={settings.methods.email}
                    onCheckedChange={(checked) => 
                      setSettings({ 
                        ...settings, 
                        methods: { ...settings.methods, email: checked }
                      })
                    }
                    disabled={!settings.enabled}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

            <Button onClick={handleSave} className="w-full" disabled={loading}>
              <Save className="w-4 h-4 mr-2" />
              {loading ? 'Saving...' : 'Save 2FA Settings'}
            </Button>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
