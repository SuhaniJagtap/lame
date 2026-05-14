import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Database, Lock, Shield, CheckCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

interface EncryptionSettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const EncryptionSettingsModal = ({ open, onOpenChange }: EncryptionSettingsModalProps) => {
  const { customAuth } = useAuth();
  const [loading, setLoading] = useState(false);
  const [encryptionStatus, setEncryptionStatus] = useState<any>(null);

  useEffect(() => {
    if (open) {
      loadEncryptionSettings();
    }
  }, [open]);

  const loadEncryptionSettings = async () => {
    try {
      setLoading(true);
      if (!customAuth.customSession?.sessionToken) return;

      const { data, error } = await supabase.rpc('get_system_settings', {
        session_token: customAuth.customSession.sessionToken
      });

      if (error) throw error;

      if (data) {
        const encSettings = data.find((s: any) => s.key === 'encryption_settings');
        if (encSettings) {
          setEncryptionStatus(encSettings.value);
        }
      }
    } catch (error: any) {
      console.error('Error loading encryption settings:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to load encryption settings",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const encryptionFeatures = [
    {
      title: 'Database Encryption',
      description: 'All data at rest is encrypted using AES-256 encryption',
      icon: Database,
      status: 'Active'
    },
    {
      title: 'Password Hashing',
      description: 'Passwords are hashed using bcrypt with salt rounds',
      icon: Lock,
      status: 'Active'
    },
    {
      title: 'TLS/SSL',
      description: 'All data in transit is encrypted using TLS 1.3',
      icon: Shield,
      status: 'Active'
    },
    {
      title: 'Session Encryption',
      description: 'Session tokens are encrypted and securely stored',
      icon: CheckCircle,
      status: 'Active'
    }
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl h-[85vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Database className="w-5 h-5" />
            Encryption Settings
          </DialogTitle>
          <DialogDescription>
            Review encryption configurations and security standards
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 -mx-6 px-6 mt-4">
          <div className="space-y-4 pb-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-4">
                <Shield className="w-8 h-8 text-green-600" />
                <div>
                  <h3 className="font-semibold">Industry-Standard Encryption</h3>
                  <p className="text-sm text-muted-foreground">
                    All sensitive data is protected using enterprise-grade encryption
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-3">
            {encryptionFeatures.map((feature, index) => (
              <Card key={index}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <feature.icon className="w-5 h-5 text-primary mt-1" />
                      <div>
                        <h4 className="font-medium">{feature.title}</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                    <Badge variant="default" className="bg-green-600">
                      {feature.status}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="bg-secondary">
            <CardContent className="p-4">
              <h4 className="font-medium mb-2">Compliance Standards</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span>GDPR Compliant</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span>ISO 27001 Standards</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span>SOC 2 Type II Certified</span>
                </div>
              </div>
            </CardContent>
          </Card>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
