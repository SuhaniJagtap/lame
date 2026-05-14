import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Settings, Shield, Database, Bell, Globe, Lock, Server } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

const SystemSettings = () => {
  const { customAuth } = useAuth();
  const [settings, setSettings] = useState({
    systemName: 'LAME System',
    systemEmail: 'admin@system.com',
    maintenanceMode: false,
    allowRegistrations: true,
    requireEmailVerification: false,
    sessionTimeout: '24',
    maxLoginAttempts: '5',
    backupFrequency: 'daily',
    logRetention: '30',
    emailNotifications: true,
    smsNotifications: false,
    auditLogging: true
  });

  const [loading, setLoading] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(true);

  // Load settings from database on mount
  useEffect(() => {
    const loadSettings = async () => {
      if (!customAuth.customSession?.sessionToken) {
        setLoadingSettings(false);
        return;
      }

      try {
        const { data, error } = await supabase.rpc('get_system_settings', {
          session_token: customAuth.customSession.sessionToken
        });

        if (error) {
          console.error('Error loading settings:', error);
          toast.error('Failed to load settings');
          return;
        }

        if (data && data.length > 0) {
          const loadedSettings: any = {};
          
          data.forEach((setting: any) => {
            const value = setting.value;
            if (typeof value === 'object' && value !== null) {
              if (setting.key === 'general') {
                loadedSettings.systemName = value.systemName;
                loadedSettings.systemEmail = value.systemEmail;
                loadedSettings.maintenanceMode = value.maintenanceMode;
              } else if (setting.key === 'security') {
                loadedSettings.allowRegistrations = value.allowRegistrations;
                loadedSettings.requireEmailVerification = value.requireEmailVerification;
                loadedSettings.sessionTimeout = value.sessionTimeout;
                loadedSettings.maxLoginAttempts = value.maxLoginAttempts;
              } else if (setting.key === 'database') {
                loadedSettings.backupFrequency = value.backupFrequency;
                loadedSettings.logRetention = value.logRetention;
                loadedSettings.auditLogging = value.auditLogging;
              } else if (setting.key === 'notifications') {
                loadedSettings.emailNotifications = value.emailNotifications;
                loadedSettings.smsNotifications = value.smsNotifications;
              }
            }
          });

          setSettings((prev) => ({ ...prev, ...loadedSettings }));
        }
      } catch (error) {
        console.error('Error loading settings:', error);
        toast.error('Failed to load settings');
      } finally {
        setLoadingSettings(false);
      }
    };

    loadSettings();
  }, [customAuth.customSession?.sessionToken]);

  const handleSaveSettings = async () => {
    if (!customAuth.customSession?.sessionToken) {
      toast.error('You must be logged in to save settings');
      return;
    }

    setLoading(true);
    try {
      // Prepare settings data grouped by category
      const settingsData = [
        {
          key: 'general',
          value: {
            systemName: settings.systemName,
            systemEmail: settings.systemEmail,
            maintenanceMode: settings.maintenanceMode
          }
        },
        {
          key: 'security',
          value: {
            allowRegistrations: settings.allowRegistrations,
            requireEmailVerification: settings.requireEmailVerification,
            sessionTimeout: settings.sessionTimeout,
            maxLoginAttempts: settings.maxLoginAttempts
          }
        },
        {
          key: 'database',
          value: {
            backupFrequency: settings.backupFrequency,
            logRetention: settings.logRetention,
            auditLogging: settings.auditLogging
          }
        },
        {
          key: 'notifications',
          value: {
            emailNotifications: settings.emailNotifications,
            smsNotifications: settings.smsNotifications
          }
        }
      ];

      // Save each category using RPC function
      for (const settingGroup of settingsData) {
        const { error } = await supabase.rpc('upsert_system_setting', {
          session_token: customAuth.customSession.sessionToken,
          setting_key: settingGroup.key,
          setting_value: settingGroup.value
        });

        if (error) {
          throw error;
        }
      }

      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSettingChange = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">System Settings</h1>
        <p className="text-gray-600">Configure system-wide settings and preferences</p>
      </div>

      {loadingSettings ? (
        <div className="flex justify-center items-center p-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* General Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              General Settings
            </CardTitle>
            <CardDescription>
              Basic system configuration
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="system-name">System Name</Label>
              <Input
                id="system-name"
                value={settings.systemName}
                onChange={(e) => handleSettingChange('systemName', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="system-email">System Email</Label>
              <Input
                id="system-email"
                type="email"
                value={settings.systemEmail}
                onChange={(e) => handleSettingChange('systemEmail', e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Maintenance Mode</Label>
                <p className="text-sm text-gray-500">Temporarily disable system access</p>
              </div>
              <Switch
                checked={settings.maintenanceMode}
                onCheckedChange={(checked) => handleSettingChange('maintenanceMode', checked)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Security Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Security Settings
            </CardTitle>
            <CardDescription>
              Authentication and security configuration
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Allow New Registrations</Label>
                <p className="text-sm text-gray-500">Enable user self-registration</p>
              </div>
              <Switch
                checked={settings.allowRegistrations}
                onCheckedChange={(checked) => handleSettingChange('allowRegistrations', checked)}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Email Verification Required</Label>
                <p className="text-sm text-gray-500">Require email verification for new accounts</p>
              </div>
              <Switch
                checked={settings.requireEmailVerification}
                onCheckedChange={(checked) => handleSettingChange('requireEmailVerification', checked)}
              />
            </div>
            <div>
              <Label htmlFor="session-timeout">Session Timeout (hours)</Label>
              <Input
                id="session-timeout"
                type="number"
                value={settings.sessionTimeout}
                onChange={(e) => handleSettingChange('sessionTimeout', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="max-attempts">Max Login Attempts</Label>
              <Input
                id="max-attempts"
                type="number"
                value={settings.maxLoginAttempts}
                onChange={(e) => handleSettingChange('maxLoginAttempts', e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Database Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              Database Settings
            </CardTitle>
            <CardDescription>
              Database maintenance and backup configuration
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Backup Frequency</Label>
              <select
                className="w-full mt-1 p-2 border rounded-md"
                value={settings.backupFrequency}
                onChange={(e) => handleSettingChange('backupFrequency', e.target.value)}
              >
                <option value="hourly">Hourly</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <div>
              <Label htmlFor="log-retention">Log Retention (days)</Label>
              <Input
                id="log-retention"
                type="number"
                value={settings.logRetention}
                onChange={(e) => handleSettingChange('logRetention', e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Audit Logging</Label>
                <p className="text-sm text-gray-500">Enable system audit trails</p>
              </div>
              <Switch
                checked={settings.auditLogging}
                onCheckedChange={(checked) => handleSettingChange('auditLogging', checked)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Notification Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Notification Settings
            </CardTitle>
            <CardDescription>
              System notification preferences
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Email Notifications</Label>
                <p className="text-sm text-gray-500">Send notifications via email</p>
              </div>
              <Switch
                checked={settings.emailNotifications}
                onCheckedChange={(checked) => handleSettingChange('emailNotifications', checked)}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>SMS Notifications</Label>
                <p className="text-sm text-gray-500">Send notifications via SMS</p>
              </div>
              <Switch
                checked={settings.smsNotifications}
                onCheckedChange={(checked) => handleSettingChange('smsNotifications', checked)}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Server className="w-5 h-5" />
            System Status
          </CardTitle>
          <CardDescription>
            Current system health and statistics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-green-600">Online</div>
              <div className="text-sm text-gray-500">System Status</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-blue-600">99.9%</div>
              <div className="text-sm text-gray-500">Uptime</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-purple-600">45ms</div>
              <div className="text-sm text-gray-500">Response Time</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-orange-600">2.1GB</div>
              <div className="text-sm text-gray-500">Storage Used</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button 
          onClick={handleSaveSettings} 
          disabled={loading || loadingSettings}
          className="min-w-32"
        >
          {loading ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>
        </>
      )}
    </div>
  );
};

export default SystemSettings;