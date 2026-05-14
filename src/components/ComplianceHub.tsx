
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Clock,
  FileText,
  Upload,
  Download,
  Calendar,
  TrendingUp,
  Users,
  Car,
  Eye,
  Trash2,
  RotateCcw,
  Shield,
  Eye as ViewIcon
} from 'lucide-react';
import { ChecklistDetailsModal } from './compliance/ChecklistDetailsModal';
import { DocumentUploadModal } from './compliance/DocumentUploadModal';
import { DocumentRenewalModal } from './compliance/DocumentRenewalModal';
import { DocumentViewerModal } from './compliance/DocumentViewerModal';
import { ChecklistUploadModal } from './compliance/ChecklistUploadModal';
import { ChecklistCompletionModal } from './compliance/ChecklistCompletionModal';
import { ComplianceReportModal } from './compliance/ComplianceReportModal';
import { AuditLogFilters } from './compliance/AuditLogFilters';
import { checklistService } from '@/services/checklistService';
import { VehicleChecklist } from '@/types/checklist';
import { useComplianceDocuments } from '@/hooks/useComplianceDocuments';
import { useAuditLogs } from '@/hooks/useAuditLogs';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const ComplianceHub = () => {
  const [selectedChecklist, setSelectedChecklist] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [focusOnIssues, setFocusOnIssues] = useState(false);
  const [checklists, setChecklists] = useState<VehicleChecklist[]>([]);
  const [activeTab, setActiveTab] = useState('documents');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isRenewalModalOpen, setIsRenewalModalOpen] = useState(false);
  const [isViewerModalOpen, setIsViewerModalOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<any>(null);
  const [isChecklistUploadModalOpen, setIsChecklistUploadModalOpen] = useState(false);
  const [isChecklistCompletionModalOpen, setIsChecklistCompletionModalOpen] = useState(false);
  const [isComplianceReportModalOpen, setIsComplianceReportModalOpen] = useState(false);

  // Audit log filters state
  const [auditFilters, setAuditFilters] = useState({
    actionType: '',
    entityType: '',
    userName: '',
    dateFrom: '',
    dateTo: ''
  });

  const {
    documents,
    loading: documentsLoading,
    uploadDocument,
    renewDocument,
    downloadDocument,
    deleteDocument,
  } = useComplianceDocuments();

  const { auditLogs, loading: auditLoading, createAuditLog, refetch: refetchAuditLogs } = useAuditLogs();

  // Create wrapper functions that return Promise<void> for audit logging
  const createAuditLogWrapper = async (data: any) => {
    try {
      await createAuditLog(data);
    } catch (error) {
      console.error('Failed to create audit log:', error);
    }
  };

  const loadChecklists = () => {
    console.log('Loading checklists from service...');
    checklistService.debugState();
    const allChecklists = checklistService.getAllChecklists();
    console.log('Loaded checklists from service:', allChecklists.length, 'items');
    
    allChecklists.forEach((checklist, index) => {
      console.log(`Checklist ${index + 1} (${checklist.vehicleNumber}):`, {
        completed: checklist.completedItems,
        issues: checklist.issueItems,
        status: checklist.overallStatus,
        lastModified: checklist.lastModified
      });
    });
    
    setChecklists(allChecklists);
  };

  useEffect(() => {
    console.log('ComplianceHub mounted, loading initial data...');
    loadChecklists();
    
    const interval = setInterval(() => {
      console.log('Auto-refresh checklists...');
      loadChecklists();
    }, 10000);
    
    return () => clearInterval(interval);
  }, []);

  const handleUploadChecklist = async (checklistData: any) => {
    try {
      console.log('Processing uploaded checklist:', checklistData);
      
      if (checklistData.type === 'file' && checklistData.file) {
        // Handle file upload
        console.log('Processing file upload:', checklistData.file.name);
        
        try {
          const template = await checklistService.parseUploadedFile(checklistData.file);
          console.log('Parsed template:', template);
          
          checklistService.addTemplate(template);

          // Create audit log
          try {
            await createAuditLog({
              action_type: 'Checklist Template Uploaded',
              entity_type: 'template',
              entity_id: template.id,
              description: `Checklist template "${template.name}" uploaded from file`,
              metadata: {
                template_name: template.name,
                file_name: checklistData.file.name,
                vehicle_type: template.vehicleType,
                items_count: template.items.length
              }
            });
            console.log('Audit log created for template upload');
          } catch (auditError) {
            console.error('Failed to create audit log for template upload:', auditError);
          }
          
          toast.success(`Checklist template "${template.name}" uploaded successfully! Sample vehicles have been created.`);
          
          // Refresh the checklists to show new data
          loadChecklists();
          // Refresh audit logs
          setTimeout(() => refetchAuditLogs(), 1000);
          
        } catch (error) {
          console.error('File parsing error:', error);
          toast.error(error instanceof Error ? error.message : 'Failed to parse uploaded file');
          throw error;
        }
        
      } else if (checklistData.type === 'manual' && checklistData.template) {
        // Handle manual template creation
        console.log('Processing manual template creation:', checklistData.template);
        
        try {
          const template = checklistService.createChecklistFromManualTemplate(checklistData.template);
          console.log('Created manual template:', template);

          // Create audit log
          try {
            await createAuditLog({
              action_type: 'Checklist Template Created',
              entity_type: 'template',
              entity_id: template.id,
              description: `Checklist template "${template.name}" created manually`,
              metadata: {
                template_name: template.name,
                vehicle_type: template.vehicleType,
                items_count: template.items.length
              }
            });
            console.log('Audit log created for manual template creation');
          } catch (auditError) {
            console.error('Failed to create audit log for manual template creation:', auditError);
          }
          
          toast.success(`Checklist template "${template.name}" created successfully! Sample vehicles have been created.`);
          
          // Refresh the checklists to show new data
          loadChecklists();
          // Refresh audit logs
          setTimeout(() => refetchAuditLogs(), 1000);
          
        } catch (error) {
          console.error('Manual template creation error:', error);
          toast.error(error instanceof Error ? error.message : 'Failed to create checklist template');
          throw error;
        }
      } else {
        throw new Error('Invalid checklist data provided');
      }
      
    } catch (error) {
      console.error('Error uploading checklist:', error);
      // Error toast is already handled in the try blocks above
    }
  };

  const handleViewDetails = (checklist: VehicleChecklist) => {
    console.log('Opening details for checklist:', checklist.vehicleNumber);
    
    const legacyFormat = {
      vehicle: checklist.vehicleNumber,
      driver: checklist.driver,
      route: checklist.route,
      date: checklist.date,
      score: `${checklist.completionPercentage}%`,
      issues: checklist.issueItems,
      status: getStatusText(checklist.overallStatus)
    };
    
    setSelectedChecklist(legacyFormat);
    setFocusOnIssues(false);
    setIsModalOpen(true);
  };

  const handleCompleteChecklist = (checklist: VehicleChecklist) => {
    console.log('Opening checklist for completion:', checklist.vehicleNumber, 'Issues:', checklist.issueItems);
    
    const legacyFormat = {
      vehicle: checklist.vehicleNumber,
      driver: checklist.driver,
      route: checklist.route,
      date: checklist.date,
      score: `${checklist.completionPercentage}%`,
      issues: checklist.issueItems,
      status: getStatusText(checklist.overallStatus)
    };
    
    setSelectedChecklist(legacyFormat);
    setFocusOnIssues(checklist.issueItems > 0);
    setIsModalOpen(true);
  };

  const handleSubmitCompletedChecklist = async (completedChecklistData: any) => {
    try {
      console.log('Processing submitted checklist:', completedChecklistData);
      
      const submittedChecklist = checklistService.submitCompletedChecklist(completedChecklistData);

      // Create audit log
      try {
        await createAuditLog({
          action_type: 'Checklist Submitted',
          entity_type: 'checklist',
          entity_id: completedChecklistData.vehicleNumber,
          description: `Safety checklist submitted for vehicle ${completedChecklistData.vehicleNumber}`,
          metadata: {
            vehicle_number: completedChecklistData.vehicleNumber,
            driver: completedChecklistData.driver,
            route: completedChecklistData.route,
            completion_percentage: submittedChecklist.completionPercentage,
            issues_count: submittedChecklist.issueItems
          }
        });
        console.log('Audit log created for checklist submission');
      } catch (auditError) {
        console.error('Failed to create audit log for checklist submission:', auditError);
      }
      
      toast.success(`Checklist for vehicle ${completedChecklistData.vehicleNumber} submitted successfully!`);
      
      // Refresh the checklists to show new data
      loadChecklists();
      // Refresh audit logs
      setTimeout(() => refetchAuditLogs(), 1000);
      
    } catch (error) {
      console.error('Error submitting checklist:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to submit checklist');
    }
  };

  const handleUpdateChecklist = async (updatedLegacyChecklist: any) => {
    console.log('=== CHECKLIST UPDATE RECEIVED ===');
    console.log('Updated checklist from modal:', updatedLegacyChecklist);

    // Create audit log for checklist update
    try {
      await createAuditLog({
        action_type: 'Checklist Updated',
        entity_type: 'checklist',
        entity_id: updatedLegacyChecklist.vehicle,
        description: `Safety checklist updated for vehicle ${updatedLegacyChecklist.vehicle}`,
        metadata: {
          vehicle_number: updatedLegacyChecklist.vehicle,
          driver: updatedLegacyChecklist.driver,
          route: updatedLegacyChecklist.route,
          status: updatedLegacyChecklist.status,
          issues_count: updatedLegacyChecklist.issues
        }
      });
      console.log('Audit log created for checklist update');
    } catch (auditError) {
      console.error('Failed to create audit log for checklist update:', auditError);
    }
    
    console.log('Refreshing all checklists after update...');
    loadChecklists();
    // Refresh audit logs
    setTimeout(() => refetchAuditLogs(), 1000);
    
    setSelectedChecklist(updatedLegacyChecklist);
    
    console.log('=== UPDATE COMPLETE ===');
  };

  const closeModal = () => {
    console.log('Closing checklist modal...');
    setIsModalOpen(false);
    setSelectedChecklist(null);
    setFocusOnIssues(false);
    
    console.log('Modal closed, doing final refresh...');
    setTimeout(() => {
      loadChecklists();
    }, 100);
  };

  const handleViewDocument = (document: any) => {
    setSelectedDocument(document);
    setIsViewerModalOpen(true);
  };

  const handleRenewDocument = (document: any) => {
    setSelectedDocument(document);
    setIsRenewalModalOpen(true);
  };

  const handleDeleteDocument = async (documentId: string) => {
    if (window.confirm('Are you sure you want to delete this document? This action cannot be undone.')) {
      try {
        await deleteDocument(documentId, createAuditLogWrapper);
        // Refresh audit logs after deletion
        setTimeout(() => refetchAuditLogs(), 1000);
      } catch (error) {
        console.error('Failed to delete document:', error);
      }
    }
  };

  const handleUploadDocument = async (documentData: {
    type: string;
    chemical: string;
    vehicle: string;
    file: File;
    expiryDate: string;
  }) => {
    try {
      await uploadDocument(documentData, createAuditLogWrapper);
      // Refresh audit logs after upload
      setTimeout(() => refetchAuditLogs(), 1000);
    } catch (error) {
      console.error('Failed to upload document:', error);
    }
  };

  const handleRenewDocumentSubmit = async (documentId: string, newExpiryDate: string) => {
    try {
      await renewDocument(documentId, newExpiryDate, createAuditLogWrapper);
      // Refresh audit logs after renewal
      setTimeout(() => refetchAuditLogs(), 1000);
    } catch (error) {
      console.error('Failed to renew document:', error);
    }
  };

  const handleDownloadDocument = async (document: any) => {
    try {
      await downloadDocument(document, createAuditLogWrapper);
      // Refresh audit logs after download
      setTimeout(() => refetchAuditLogs(), 1000);
    } catch (error) {
      console.error('Failed to download document:', error);
    }
  };

  // Helper functions
  const getStatusText = (status: VehicleChecklist['overallStatus']) => {
    switch (status) {
      case 'completed': return 'Completed';
      case 'in_progress': return 'In Progress';
      case 'issues_found': return 'Issues Found';
      case 'pending': return 'Pending';
      default: return 'Unknown';
    }
  };

  const getStatusColor = (status: VehicleChecklist['overallStatus']) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'issues_found': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: VehicleChecklist['overallStatus']) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'in_progress': return <Clock className="w-4 h-4 text-blue-600" />;
      case 'issues_found': return <XCircle className="w-4 h-4 text-red-600" />;
      case 'pending': return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
      default: return <AlertTriangle className="w-4 h-4 text-gray-600" />;
    }
  };

  const getDocumentStatusColor = (status: string) => {
    switch (status) {
      case 'expired': return 'bg-red-100 text-red-800 border-red-200';
      case 'expiring_soon': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'valid': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getDocumentStatusText = (status: string) => {
    switch (status) {
      case 'expired': return 'Expired';
      case 'expiring_soon': return 'Expiring Soon';
      case 'valid': return 'Valid';
      default: return 'Unknown';
    }
  };

  const getDaysLeft = (expiryDate: string) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      return `${Math.abs(diffDays)} days ago`;
    } else if (diffDays === 0) {
      return 'Today';
    } else {
      return `${diffDays} days left`;
    }
  };

  const getDaysLeftColor = (expiryDate: string) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      return 'text-red-600';
    } else if (diffDays <= 30) {
      return 'text-yellow-600';
    } else {
      return 'text-green-600';
    }
  };

  const complianceStats = {
    expired: documents.filter(doc => doc.status === 'expired').length,
    expiringSoon: documents.filter(doc => doc.status === 'expiring_soon').length,
    valid: documents.filter(doc => doc.status === 'valid').length,
    overallScore: documents.length > 0 ? Math.round((documents.filter(doc => doc.status === 'valid').length / documents.length) * 100) : 100
  };

  const getActionIcon = (actionType: string) => {
    switch (actionType) {
      case 'Document Uploaded':
        return <Upload className="w-5 h-5 text-blue-600" />;
      case 'Document Downloaded':
        return <Download className="w-5 h-5 text-green-600" />;
      case 'Document Renewed':
        return <RotateCcw className="w-5 h-5 text-orange-600" />;
      case 'Document Deleted':
        return <Trash2 className="w-5 h-5 text-red-600" />;
      case 'Checklist Template Uploaded':
      case 'Checklist Template Created':
        return <FileText className="w-5 h-5 text-purple-600" />;
      case 'Checklist Submitted':
      case 'Checklist Updated':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'Document Viewed':
        return <ViewIcon className="w-5 h-5 text-gray-600" />;
      default:
        return <Shield className="w-5 h-5 text-blue-600" />;
    }
  };

  // Filter audit logs based on current filters
  const filteredAuditLogs = auditLogs.filter(log => {
    const logDate = new Date(log.created_at).toISOString().split('T')[0];
    
    return (
      (!auditFilters.actionType || log.action_type === auditFilters.actionType) &&
      (!auditFilters.entityType || log.entity_type === auditFilters.entityType) &&
      (!auditFilters.userName || (log.user_name && log.user_name.toLowerCase().includes(auditFilters.userName.toLowerCase()))) &&
      (!auditFilters.dateFrom || logDate >= auditFilters.dateFrom) &&
      (!auditFilters.dateTo || logDate <= auditFilters.dateTo)
    );
  });

  // Get unique values for filter dropdowns
  const uniqueActionTypes = [...new Set(auditLogs.map(log => log.action_type))].sort();
  const uniqueEntityTypes = [...new Set(auditLogs.map(log => log.entity_type))].sort();
  const uniqueUserNames = [...new Set(auditLogs.map(log => log.user_name).filter(Boolean))].sort() as string[];

  const handleFiltersChange = (newFilters: typeof auditFilters) => {
    setAuditFilters(newFilters);
  };

  const handleClearFilters = () => {
    setAuditFilters({
      actionType: '',
      entityType: '',
      userName: '',
      dateFrom: '',
      dateTo: ''
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Compliance Hub</h1>
          <p className="text-gray-600 mt-2">Manage safety documents, licenses, and regulatory compliance</p>
        </div>
        {activeTab !== 'audit' && (
          <div className="flex items-center space-x-3">
            <Button onClick={() => activeTab === 'checklists' ? setIsChecklistCompletionModalOpen(true) : setIsUploadModalOpen(true)}>
              <Upload className="w-4 h-4 mr-2" />
              {activeTab === 'checklists' ? 'Add Checklist' : 'Upload Document'}
            </Button>
          </div>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="documents" className="flex items-center space-x-2">
            <FileText className="w-4 h-4" />
            <span>Documents</span>
          </TabsTrigger>
          <TabsTrigger value="checklists" className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4" />
            <span>Safety Checklists</span>
          </TabsTrigger>
          <TabsTrigger value="audit" className="flex items-center space-x-2">
            <Clock className="w-4 h-4" />
            <span>Audit Logs</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="documents" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <h2 className="text-xl font-semibold mb-4">Compliance Documents</h2>
              
              <div className="space-y-4">
                {documentsLoading ? (
                  <div className="text-center py-8">Loading documents...</div>
                ) : documents.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">No documents found</div>
                ) : (
                  documents.map((document) => (
                    <Card key={document.id} className="p-4">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-start space-x-3 flex-1">
                          <div className="flex items-center justify-center w-8 h-8 bg-red-100 rounded-full">
                            <AlertTriangle className="w-4 h-4 text-red-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium text-gray-900 truncate">{document.type}</h3>
                            <p className="text-sm text-gray-600 truncate">{document.chemical} • {document.vehicle_id}</p>
                            <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                              <div className="flex items-center space-x-1">
                                <Calendar className="w-4 h-4" />
                                <span>Expires: {new Date(document.expiry_date).toLocaleDateString()}</span>
                              </div>
                              <div className={`flex items-center space-x-1 ${getDaysLeftColor(document.expiry_date)}`}>
                                <Clock className="w-4 h-4" />
                                <span>{getDaysLeft(document.expiry_date)}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <Badge className={getDocumentStatusColor(document.status)}>
                          {getDocumentStatusText(document.status)}
                        </Badge>
                      </div>
                      
                      <div className="flex flex-wrap gap-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleViewDocument(document)}
                          className="flex-1 sm:flex-none"
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleDownloadDocument(document)}
                          className="flex-1 sm:flex-none"
                        >
                          <Download className="w-4 h-4 mr-1" />
                          Download
                        </Button>
                        <Button 
                          size="sm" 
                          className="bg-gray-800 hover:bg-gray-900 text-white flex-1 sm:flex-none"
                          onClick={() => handleRenewDocument(document)}
                        >
                          <RotateCcw className="w-4 h-4 mr-1" />
                          Renew
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => handleDeleteDocument(document.id)}
                        >
                          <Trash2 className="w-4 h-4 mr-1" />
                          Delete
                        </Button>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Compliance Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-green-600">{complianceStats.overallScore}%</div>
                    <p className="text-sm text-gray-600">Overall Compliance Score</p>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <XCircle className="w-4 h-4 text-red-600" />
                        <span className="text-sm">Expired</span>
                      </div>
                      <span className="text-sm font-medium text-red-600">{complianceStats.expired}</span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <AlertTriangle className="w-4 h-4 text-yellow-600" />
                        <span className="text-sm">Expiring Soon</span>
                      </div>
                      <span className="text-sm font-medium text-yellow-600">{complianceStats.expiringSoon}</span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <CheckCircle className="w-4 h-4 text-green-600" />
                        <span className="text-sm">Valid</span>
                      </div>
                      <span className="text-sm font-medium text-green-600">{complianceStats.valid}</span>
                    </div>
                  </div>
                  
                  <Button 
                    className="w-full bg-gray-800 hover:bg-gray-900 text-white whitespace-normal h-auto py-3"
                    onClick={() => setIsComplianceReportModalOpen(true)}
                  >
                    Generate Compliance Report
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="checklists" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Car className="w-8 h-8 text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-600">Total Vehicles</p>
                    <p className="text-2xl font-bold">{checklists.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                  <div>
                    <p className="text-sm text-gray-600">Completed</p>
                    <p className="text-2xl font-bold text-green-600">{checklists.filter(c => c.overallStatus === 'completed').length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <XCircle className="w-8 h-8 text-red-600" />
                  <div>
                    <p className="text-sm text-gray-600">Issues Found</p>
                    <p className="text-2xl font-bold text-red-600">{checklists.reduce((sum, c) => sum + c.issueItems, 0)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="w-8 h-8 text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-600">Avg. Completion</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {checklists.length > 0 ? Math.round(checklists.reduce((sum, c) => sum + c.completionPercentage, 0) / checklists.length) : 0}%
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="w-5 h-5" />
                <span>Daily Safety Checklists</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Vehicle</th>
                      <th className="text-left p-2">Driver</th>
                      <th className="text-left p-2">Route</th>
                      <th className="text-left p-2">Date</th>
                      <th className="text-left p-2">Status</th>
                      <th className="text-left p-2">Score</th>
                      <th className="text-left p-2">Issues</th>
                      <th className="text-left p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {checklists.map((checklist) => (
                      <tr key={`${checklist.vehicleId}-${checklist.lastModified}`} className="border-b hover:bg-gray-50">
                        <td className="p-2 font-medium">{checklist.vehicleNumber}</td>
                        <td className="p-2">{checklist.driver}</td>
                        <td className="p-2">{checklist.route}</td>
                        <td className="p-2">{new Date(checklist.date).toLocaleDateString()}</td>
                        <td className="p-2">
                          <div className="flex items-center space-x-2">
                            {getStatusIcon(checklist.overallStatus)}
                            <Badge className={getStatusColor(checklist.overallStatus)}>
                              {getStatusText(checklist.overallStatus)}
                            </Badge>
                          </div>
                        </td>
                        <td className="p-2">
                          <span className={`font-bold ${
                            checklist.completionPercentage === 100 ? 'text-green-600' : 
                            checklist.completionPercentage >= 80 ? 'text-blue-600' : 
                            'text-red-600'
                          }`}>
                            {checklist.completionPercentage}%
                          </span>
                        </td>
                        <td className="p-2">
                          {checklist.issueItems > 0 ? (
                            <Badge variant="destructive">{checklist.issueItems}</Badge>
                          ) : (
                            <Badge variant="secondary">0</Badge>
                          )}
                        </td>
                        <td className="p-2">
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleViewDetails(checklist)}
                            >
                              View Details
                            </Button>
                            {checklist.overallStatus !== 'completed' && (
                              <Button
                                size="sm"
                                onClick={() => handleCompleteChecklist(checklist)}
                                className={checklist.issueItems > 0 ? 'bg-red-600 hover:bg-red-700' : ''}
                              >
                                {checklist.issueItems > 0 ? 'Fix Issues' : 'Complete'}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit" className="space-y-6">
          <AuditLogFilters
            filters={auditFilters}
            onFiltersChange={handleFiltersChange}
            onClearFilters={handleClearFilters}
            actionTypes={uniqueActionTypes}
            entityTypes={uniqueEntityTypes}
            userNames={uniqueUserNames}
          />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Audit Trail</span>
                <Badge variant="secondary">
                  {filteredAuditLogs.length} of {auditLogs.length} entries
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {auditLoading ? (
                <div className="text-center py-8">Loading audit logs...</div>
              ) : filteredAuditLogs.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  {auditLogs.length === 0 ? 'No audit logs found' : 'No audit logs match the current filters'}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredAuditLogs.map((log) => (
                    <div key={log.id} className="flex items-start space-x-3 p-4 border rounded-lg">
                      <div className="flex items-center justify-center w-10 h-10 bg-blue-100 rounded-full">
                        {getActionIcon(log.action_type)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h3 className="font-medium text-gray-900">{log.action_type}</h3>
                          <span className="text-sm text-gray-500">
                            {new Date(log.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">{log.description}</p>
                        <p className="text-xs text-gray-500 mt-1">by {log.user_name || 'System'}</p>
                        {log.metadata && Object.keys(log.metadata).length > 0 && (
                          <div className="mt-2 text-xs text-gray-400">
                            {log.entity_type === 'document' && log.metadata.vehicle_id != null && (
                              <span>Vehicle: {String(log.metadata.vehicle_id)}</span>
                            )}
                            {log.entity_type === 'checklist' && log.metadata.vehicle_number != null && (
                              <span>Vehicle: {String(log.metadata.vehicle_number)}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ChecklistDetailsModal
        isOpen={isModalOpen}
        onClose={closeModal}
        checklist={selectedChecklist}
        onUpdate={handleUpdateChecklist}
        focusOnIssues={focusOnIssues}
      />

      <DocumentUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onUpload={handleUploadDocument}
      />

      <DocumentRenewalModal
        isOpen={isRenewalModalOpen}
        onClose={() => setIsRenewalModalOpen(false)}
        document={selectedDocument}
        onRenew={handleRenewDocumentSubmit}
      />

      <DocumentViewerModal
        isOpen={isViewerModalOpen}
        onClose={() => setIsViewerModalOpen(false)}
        document={selectedDocument}
      />

      <ChecklistUploadModal
        isOpen={isChecklistUploadModalOpen}
        onClose={() => setIsChecklistUploadModalOpen(false)}
        onUpload={handleUploadChecklist}
      />

      <ChecklistCompletionModal
        isOpen={isChecklistCompletionModalOpen}
        onClose={() => setIsChecklistCompletionModalOpen(false)}
        onSubmit={handleSubmitCompletedChecklist}
      />

      <ComplianceReportModal
        isOpen={isComplianceReportModalOpen}
        onClose={() => setIsComplianceReportModalOpen(false)}
        documents={documents}
        checklists={checklists}
      />
    </div>
  );
};

export default ComplianceHub;
