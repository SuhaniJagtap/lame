import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Shield, AlertTriangle, CheckCircle, Users, Settings, Database, Lock, Eye, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { rpc } from '@/lib/rpc';
import { useAuditLogs } from '@/hooks/useAuditLogs';
import { UserPermissionsModal } from './security/UserPermissionsModal';
import { AuditLogsModal } from './security/AuditLogsModal';
import { PasswordPoliciesModal } from './security/PasswordPoliciesModal';
import { SessionManagementModal } from './security/SessionManagementModal';
import { EncryptionSettingsModal } from './security/EncryptionSettingsModal';
import { TwoFactorSettingsModal } from './security/TwoFactorSettingsModal';

interface SecurityScan {
  id: string;
  type: 'vulnerability' | 'permission' | 'access' | 'data';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  status: 'active' | 'resolved' | 'ignored';
  lastChecked: string;
}

interface SecurityMetrics {
  totalScans: number;
  vulnerabilities: number;
  resolved: number;
  lastScanDate: string;
  systemHealth: 'healthy' | 'warning' | 'critical';
}

const SecurityManagement = () => {
  const { customAuth } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [scanResults, setScanResults] = useState<SecurityScan[]>([]);
  const [metrics, setMetrics] = useState<SecurityMetrics>({
    totalScans: 0,
    vulnerabilities: 0,
    resolved: 0,
    lastScanDate: new Date().toISOString(),
    systemHealth: 'healthy'
  });
  const [userCount, setUserCount] = useState(0);
  const [recentLoginAttempts, setRecentLoginAttempts] = useState(0);
  const { auditLogs, loading: logsLoading } = useAuditLogs();
  
  // Modal states
  const [permissionsModalOpen, setPermissionsModalOpen] = useState(false);
  const [auditLogsModalOpen, setAuditLogsModalOpen] = useState(false);
  const [passwordPoliciesModalOpen, setPasswordPoliciesModalOpen] = useState(false);
  const [sessionManagementModalOpen, setSessionManagementModalOpen] = useState(false);
  const [encryptionSettingsModalOpen, setEncryptionSettingsModalOpen] = useState(false);
  const [twoFactorModalOpen, setTwoFactorModalOpen] = useState(false);

  useEffect(() => {
    loadSecurityData();
  }, [auditLogs]);

  const loadSecurityData = async () => {
    try {
      // Verify session exists
      if (!customAuth?.customSession?.sessionToken) {
        console.warn('No valid session token available');
        setMetrics({
          totalScans: 0,
          vulnerabilities: 0,
          resolved: 0,
          lastScanDate: new Date().toISOString(),
          systemHealth: 'healthy'
        });
        return;
      }

      const sessionToken = customAuth.customSession.sessionToken;

      // Fetch all profiles via RPC and derive counts client-side
      const { data: profiles, error: profilesError } = await rpc('get_user_profiles', {
        session_token: sessionToken,
      });
      if (profilesError) {
        console.error('Error fetching user profiles:', profilesError);
      }
      const profileList = profiles ?? [];
      const adminCount = profileList.filter((p) => p.role === 'super_admin').length;
      const totalUsers = profileList.filter((p) => p.is_active).length;
      const unassignedUsers = profileList.filter(
        (p) => !p.company_id && p.role !== 'super_admin',
      );

      setUserCount(totalUsers);

      // Check for failed login attempts from audit logs
      const failedLogins = auditLogs?.filter(log => 
        log.action_type === 'LOGIN_FAILED' || 
        (log.description?.toLowerCase().includes('failed') && log.action_type === 'LOGIN')
      ).length || 0;

      setRecentLoginAttempts(failedLogins);

      // Generate security scan results based on real data
      const securityScans: SecurityScan[] = [];

      // Check 1: Multiple super admins
      if (adminCount > 1) {
        securityScans.push({
          id: 'admin-check',
          type: 'permission',
          severity: 'medium',
          title: 'Multiple Super Admin Accounts',
          description: `There are ${adminCount} super admin accounts. Consider limiting super admin access to essential personnel only.`,
          status: 'active',
          lastChecked: new Date().toISOString()
        });
      }

      // Check 2: Failed login attempts
      if (failedLogins > 5) {
        securityScans.push({
          id: 'login-attempts',
          type: 'access',
          severity: failedLogins > 20 ? 'high' : 'medium',
          title: 'Suspicious Login Activity',
          description: `${failedLogins} failed login attempts detected in recent audit logs. Monitor for potential unauthorized access attempts.`,
          status: 'active',
          lastChecked: new Date().toISOString()
        });
      }

      // Check 3: Inactive users with credentials
      const { data: credentialList, error: credError } = await rpc('get_user_credentials', {
        session_token: sessionToken,
      });
      if (credError) {
        console.error('Error fetching credentials:', credError);
      }
      const inactiveCredentials = (credentialList ?? []).filter((c) => !c.is_active);
      if (inactiveCredentials.length > 0) {
        securityScans.push({
          id: 'inactive-users',
          type: 'access',
          severity: 'low',
          title: 'Inactive User Credentials',
          description: `${inactiveCredentials.length} inactive user accounts still have login credentials. Consider removing credentials for inactive users.`,
          status: 'active',
          lastChecked: new Date().toISOString()
        });
      }

      // Check 4: Users without proper company assignment (already computed above)
      if (unassignedUsers.length > 0) {
        securityScans.push({
          id: 'unassigned-users',
          type: 'permission',
          severity: 'medium',
          title: 'Users Without Company Assignment',
          description: `${unassignedUsers.length} users are not assigned to any company. This may indicate permission issues.`,
          status: 'active',
          lastChecked: new Date().toISOString()
        });
      }

      // Check 5: System health check
      if (securityScans.length === 0) {
        securityScans.push({
          id: 'all-clear',
          type: 'vulnerability',
          severity: 'low',
          title: 'No Critical Issues Detected',
          description: 'System security scan completed successfully. No major security concerns identified.',
          status: 'resolved',
          lastChecked: new Date().toISOString()
        });
      }

      setScanResults(securityScans);
      setMetrics({
        totalScans: securityScans.length,
        vulnerabilities: securityScans.filter(s => s.status === 'active').length,
        resolved: securityScans.filter(s => s.status === 'resolved').length,
        lastScanDate: new Date().toISOString(),
        systemHealth: securityScans.some(s => s.severity === 'critical' && s.status === 'active') ? 'critical' :
                     securityScans.some(s => s.severity === 'high' && s.status === 'active') ? 'warning' : 'healthy'
      });

    } catch (error: any) {
      console.error('Error loading security data:', error);
      
      // Set default metrics even on error
      setMetrics({
        totalScans: 0,
        vulnerabilities: 0,
        resolved: 0,
        lastScanDate: new Date().toISOString(),
        systemHealth: 'healthy'
      });
      
      // Show specific error message
      const errorMsg = error?.message || 'Unknown error occurred';
      toast.error(`Failed to load security data: ${errorMsg}`);
    }
  };

  const runSecurityScan = async () => {
    setLoading(true);
    try {
      toast.info('Running comprehensive security scan...');
      
      // Refresh data from database
      await loadSecurityData();
      
      toast.success('Security scan completed successfully');
    } catch (error) {
      toast.error('Security scan failed');
    } finally {
      setLoading(false);
    }
  };

  const resolveIssue = (issueId: string) => {
    setScanResults(prev => 
      prev.map(issue => 
        issue.id === issueId 
          ? { ...issue, status: 'resolved' as const }
          : issue
      )
    );
    
    // Update metrics
    setMetrics(prev => ({
      ...prev,
      vulnerabilities: prev.vulnerabilities - 1,
      resolved: prev.resolved + 1,
      systemHealth: prev.vulnerabilities - 1 === 0 ? 'healthy' : prev.systemHealth
    }));
    
    toast.success('Security issue marked as resolved');
  };

  const viewIssueDetails = (issue: SecurityScan) => {
    toast.info(`Issue Details: ${issue.title}`, {
      description: issue.description,
      duration: 5000,
    });
  };

  const handleReviewPermissions = () => {
    setPermissionsModalOpen(true);
  };

  const handleAuditLogs = () => {
    setAuditLogsModalOpen(true);
  };

  const handlePasswordPolicies = () => {
    setPasswordPoliciesModalOpen(true);
  };

  const handleSessionManagement = () => {
    setSessionManagementModalOpen(true);
  };

  const handleEncryptionSettings = () => {
    setEncryptionSettingsModalOpen(true);
  };

  const handleTwoFactorSettings = () => {
    setTwoFactorModalOpen(true);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const getHealthColor = (health: string) => {
    switch (health) {
      case 'healthy': return 'text-green-600';
      case 'warning': return 'text-yellow-600';
      case 'critical': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getHealthIcon = (health: string) => {
    switch (health) {
      case 'healthy': return <CheckCircle className="w-5 h-5" />;
      case 'warning': return <AlertTriangle className="w-5 h-5" />;
      case 'critical': return <AlertTriangle className="w-5 h-5" />;
      default: return <Shield className="w-5 h-5" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Security Management</h1>
          <p className="text-gray-600">Monitor and manage system security</p>
        </div>
        <Button 
          onClick={runSecurityScan}
          disabled={loading}
          className="flex items-center gap-2"
        >
          <Shield className="w-4 h-4" />
          {loading ? 'Scanning...' : 'Run Security Scan'}
        </Button>
      </div>

      {/* Security Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">System Health</p>
                <div className={`flex items-center gap-2 ${getHealthColor(metrics.systemHealth)}`}>
                  {getHealthIcon(metrics.systemHealth)}
                  <span className="text-2xl font-bold capitalize">{metrics.systemHealth}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Issues</p>
                <p className="text-2xl font-bold">{metrics.totalScans}</p>
              </div>
              <Database className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Vulnerabilities</p>
                <p className="text-2xl font-bold text-red-600">{metrics.vulnerabilities}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Resolved Issues</p>
                <p className="text-2xl font-bold text-green-600">{metrics.resolved}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Security Issues */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            Security Issues
          </CardTitle>
          <CardDescription>
            Review and resolve identified security vulnerabilities
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {scanResults.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No security issues found. Run a security scan to check for vulnerabilities.
              </div>
            ) : (
              scanResults.map((issue) => (
                <div key={issue.id} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge className={`${getSeverityColor(issue.severity)} text-white`}>
                          {issue.severity.toUpperCase()}
                        </Badge>
                        <Badge variant={issue.status === 'resolved' ? 'default' : 'secondary'}>
                          {issue.status.toUpperCase()}
                        </Badge>
                        <span className="text-sm text-gray-500">
                          {new Date(issue.lastChecked).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="font-semibold text-lg">{issue.title}</h3>
                      <p className="text-gray-600 mb-3">{issue.description}</p>
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        {issue.type === 'vulnerability' && <Lock className="w-4 h-4" />}
                        {issue.type === 'permission' && <Users className="w-4 h-4" />}
                        {issue.type === 'access' && <Shield className="w-4 h-4" />}
                        {issue.type === 'data' && <Database className="w-4 h-4" />}
                        <span className="capitalize">{issue.type} Issue</span>
                      </div>
                    </div>
                     {issue.status === 'active' && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => resolveIssue(issue.id)}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Mark Resolved
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => viewIssueDetails(issue)}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View Details
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Security Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              User Access Management
            </CardTitle>
            <CardDescription>
              Manage user permissions and access controls
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={handleReviewPermissions}
            >
              <Users className="w-4 h-4 mr-2" />
              Review User Permissions ({userCount} users)
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={handleAuditLogs}
            >
              <Shield className="w-4 h-4 mr-2" />
              Audit Access Logs ({auditLogs?.length || 0} entries)
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={handleTwoFactorSettings}
            >
              <Lock className="w-4 h-4 mr-2" />
              Configure 2FA Settings
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Security Configuration
            </CardTitle>
            <CardDescription>
              Configure system security settings
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={handlePasswordPolicies}
            >
              <Settings className="w-4 h-4 mr-2" />
              Password Policies
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={handleSessionManagement}
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Session Management
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={handleEncryptionSettings}
            >
              <Database className="w-4 h-4 mr-2" />
              Encryption Settings
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Modals */}
      <UserPermissionsModal 
        open={permissionsModalOpen} 
        onOpenChange={setPermissionsModalOpen} 
      />
      <AuditLogsModal 
        open={auditLogsModalOpen} 
        onOpenChange={setAuditLogsModalOpen}
        auditLogs={auditLogs || []}
      />
      <PasswordPoliciesModal 
        open={passwordPoliciesModalOpen} 
        onOpenChange={setPasswordPoliciesModalOpen}
      />
      <SessionManagementModal 
        open={sessionManagementModalOpen} 
        onOpenChange={setSessionManagementModalOpen}
      />
      <EncryptionSettingsModal 
        open={encryptionSettingsModalOpen} 
        onOpenChange={setEncryptionSettingsModalOpen}
      />
      <TwoFactorSettingsModal 
        open={twoFactorModalOpen} 
        onOpenChange={setTwoFactorModalOpen}
      />
    </div>
  );
};

export default SecurityManagement;