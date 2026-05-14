import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  User, 
  Car, 
  Route,
  Calendar,
  Download,
  ExternalLink,
  Edit,
  Save,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { checklistService } from '@/services/checklistService';
import { ChecklistItem, VehicleChecklist } from '@/types/checklist';

interface ChecklistDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  checklist: any; // Legacy prop for compatibility
  onUpdate?: (updatedChecklist: any) => void;
  focusOnIssues?: boolean;
}

// Helper function to format date for display
const formatDate = (dateString: string) => {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  } catch (error) {
    console.error('Date formatting error:', error);
    return dateString;
  }
};

// Helper function for CSV export that Excel will properly recognize
const formatDateForCSV = (dateString: string) => {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    // Use Excel-friendly format: MM/DD/YYYY
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${month}/${day}/${year}`;
  } catch (error) {
    console.error('Date formatting error:', error);
    return '';
  }
};

// Helper functions for status handling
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

export const ChecklistDetailsModal = ({ isOpen, onClose, checklist, onUpdate, focusOnIssues = false }: ChecklistDetailsModalProps) => {
  const [dynamicChecklist, setDynamicChecklist] = useState<VehicleChecklist | null>(null);
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const issueItemRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  // Group items by category for better organization
  const groupedItems = useMemo(() => {
    if (!dynamicChecklist?.items) return {};
    
    const groups: { [category: string]: ChecklistItem[] } = {};
    dynamicChecklist.items.forEach(item => {
      if (!groups[item.category]) {
        groups[item.category] = [];
      }
      groups[item.category].push(item);
    });
    return groups;
  }, [dynamicChecklist?.items]);

  // Load or create dynamic checklist when modal opens
  useEffect(() => {
    if (isOpen && checklist) {
      console.log('Modal opening, loading checklist for vehicle:', checklist.vehicle);
      setLoading(true);
      try {
        let vehicleChecklist = checklistService.getChecklist(checklist.vehicle);
        
        if (!vehicleChecklist) {
          console.log('No existing checklist found, creating new one...');
          // Create new checklist if it doesn't exist
          vehicleChecklist = checklistService.getChecklist(
            checklist.vehicle,
            checklist.vehicle,
            checklist.driver,
            checklist.route
          );
        }
        
        console.log('Loaded checklist:', vehicleChecklist);
        setDynamicChecklist(vehicleChecklist);
      } catch (error) {
        console.error('Error loading checklist:', error);
        toast.error('Failed to load checklist data');
      } finally {
        setLoading(false);
      }
    }
  }, [isOpen, checklist]);

  // Function to notify parent of updates
  const notifyParentUpdate = (updatedChecklist: VehicleChecklist) => {
    console.log('Notifying parent of checklist update:', updatedChecklist);
    if (onUpdate) {
      const legacyFormat = {
        vehicle: updatedChecklist.vehicleNumber,
        driver: updatedChecklist.driver,
        route: updatedChecklist.route,
        date: updatedChecklist.date,
        score: `${updatedChecklist.completionPercentage}%`,
        issues: updatedChecklist.issueItems,
        status: getStatusText(updatedChecklist.overallStatus)
      };
      console.log('Calling onUpdate with:', legacyFormat);
      onUpdate(legacyFormat);
    }
  };

  // Auto-scroll to first issue when focusOnIssues is true
  useEffect(() => {
    if (isOpen && focusOnIssues && dynamicChecklist?.items) {
      const timeoutId = setTimeout(() => {
        const firstIssueItem = dynamicChecklist.items.find(item => item.status === 'issue');
        if (firstIssueItem && issueItemRefs.current[firstIssueItem.id]) {
          console.log('Scrolling to first issue item:', firstIssueItem.item);
          issueItemRefs.current[firstIssueItem.id]?.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
          });
          
          const element = issueItemRefs.current[firstIssueItem.id];
          if (element) {
            element.style.backgroundColor = '#fef3c7';
            element.style.border = '2px solid #f59e0b';
            element.style.transition = 'all 0.3s ease';
            setTimeout(() => {
              element.style.backgroundColor = '';
              element.style.border = '';
            }, 2000);
          }
        }
      }, 300);

      return () => clearTimeout(timeoutId);
    }
  }, [isOpen, focusOnIssues, dynamicChecklist]);

  if (!checklist || !dynamicChecklist) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-md">
          <div className="flex items-center justify-center p-8">
            {loading ? (
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p>Loading checklist...</p>
              </div>
            ) : (
              <p>No checklist data available</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const handleDownloadChecklist = () => {
    console.log('Starting CSV download for vehicle:', dynamicChecklist.vehicleNumber);
    
    try {
      const csvRows = [];
      
      // Header information with Excel-compatible formatting
      csvRows.push(['Safety Checklist Report']);
      csvRows.push(['Vehicle', dynamicChecklist.vehicleNumber]);
      csvRows.push(['Driver', dynamicChecklist.driver]);
      csvRows.push(['Route', dynamicChecklist.route]);
      csvRows.push(['Date', formatDateForCSV(dynamicChecklist.date)]);
      csvRows.push(['Status', getStatusText(dynamicChecklist.overallStatus)]);
      csvRows.push(['Completion Score', `${dynamicChecklist.completionPercentage}%`]);
      csvRows.push(['Issues Found', dynamicChecklist.issueItems.toString()]);
      csvRows.push(['Total Items', dynamicChecklist.totalItems.toString()]);
      csvRows.push(['Completed Items', dynamicChecklist.completedItems.toString()]);
      csvRows.push([]); // Empty row
      
      // Checklist items
      csvRows.push(['Checklist Items']);
      csvRows.push(['Category', 'Item', 'Status', 'Priority', 'Notes', 'Last Updated']);
      
      dynamicChecklist.items.forEach(item => {
        csvRows.push([
          item.category,
          item.item,
          item.status === 'completed' ? 'Passed' : item.status === 'issue' ? 'Issue' : 'Pending',
          item.priority,
          item.notes || '',
          item.lastUpdated ? formatDateForCSV(item.lastUpdated) : ''
        ]);
      });

      // Proper CSV formatting with Excel compatibility
      const csvContent = csvRows
        .map(row => row.map(cell => {
          const cellStr = String(cell || '');
          // Quote cells that contain commas, quotes, or newlines
          if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
            return `"${cellStr.replace(/"/g, '""')}"`;
          }
          return cellStr;
        }).join(','))
        .join('\r\n'); // Use Windows line endings for better Excel compatibility

      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `safety-checklist-${dynamicChecklist.vehicleNumber}-${timestamp}.csv`;
      
      // Create blob with proper encoding for Excel
      const blob = new Blob(['\uFEFF' + csvContent], { 
        type: 'text/csv;charset=utf-8;' 
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      
      link.href = url;
      link.download = filename;
      link.style.display = 'none';
      
      document.body.appendChild(link);
      link.click();
      
      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }, 100);

      toast.success(`Checklist for ${dynamicChecklist.vehicleNumber} downloaded successfully!`);
    } catch (error) {
      console.error('CSV download error:', error);
      toast.error('Failed to download checklist. Please try again.');
    }
  };

  const handleViewFullReport = () => {
    console.log('Opening full report for:', dynamicChecklist.vehicleNumber);
    
    try {
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Safety Checklist Report - ${dynamicChecklist.vehicleNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; line-height: 1.6; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
            .info { background: #f8f9fa; padding: 20px; margin-bottom: 30px; border-radius: 5px; }
            .stats { background: #e3f2fd; padding: 15px; margin-bottom: 20px; border-radius: 5px; }
            .item { border: 1px solid #ddd; padding: 15px; margin-bottom: 10px; border-radius: 5px; }
            .completed { border-left: 4px solid #4caf50; background-color: #f1f8e9; }
            .issue { border-left: 4px solid #f44336; background-color: #ffebee; }
            .pending { border-left: 4px solid #ff9800; background-color: #fff3e0; }
            .category { font-weight: bold; color: #666; font-size: 0.9em; }
            .priority { display: inline-block; padding: 2px 8px; border-radius: 3px; font-size: 0.8em; }
            .high { background-color: #ffcdd2; color: #c62828; }
            .medium { background-color: #fff3e0; color: #ef6c00; }
            .low { background-color: #f3e5f5; color: #7b1fa2; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Safety Checklist Report</h1>
            <h2>${dynamicChecklist.vehicleNumber}</h2>
            <p>Generated on ${formatDate(new Date().toISOString())}</p>
          </div>
          
          <div class="info">
            <h3>Vehicle Information</h3>
            <p><strong>Vehicle:</strong> ${dynamicChecklist.vehicleNumber}</p>
            <p><strong>Driver:</strong> ${dynamicChecklist.driver}</p>
            <p><strong>Route:</strong> ${dynamicChecklist.route}</p>
            <p><strong>Inspection Date:</strong> ${formatDate(dynamicChecklist.date)}</p>
            <p><strong>Status:</strong> ${getStatusText(dynamicChecklist.overallStatus)}</p>
            <p><strong>Last Modified:</strong> ${formatDate(dynamicChecklist.lastModified)}</p>
          </div>
          
          <div class="stats">
            <h3>Inspection Summary</h3>
            <p><strong>Completion Score:</strong> ${dynamicChecklist.completionPercentage}%</p>
            <p><strong>Total Items:</strong> ${dynamicChecklist.totalItems}</p>
            <p><strong>Completed Items:</strong> ${dynamicChecklist.completedItems}</p>
            <p><strong>Issues Found:</strong> ${dynamicChecklist.issueItems}</p>
            <p><strong>Pending Items:</strong> ${dynamicChecklist.pendingItems}</p>
          </div>
          
          <h2>Detailed Inspection Items</h2>
          ${dynamicChecklist.items.map(item => `
            <div class="item ${item.status}">
              <div class="category">${item.category}</div>
              <h3>${item.item}</h3>
              <p><strong>Status:</strong> ${item.status.charAt(0).toUpperCase() + item.status.slice(1)}</p>
              <p><strong>Priority:</strong> <span class="priority ${item.priority}">${item.priority.toUpperCase()}</span></p>
              <p><strong>Required:</strong> ${item.isRequired ? 'Yes' : 'No'}</p>
              ${item.notes ? `<p><strong>Notes:</strong> ${item.notes}</p>` : ''}
              ${item.lastUpdated ? `<p><strong>Last Updated:</strong> ${formatDate(item.lastUpdated)}</p>` : ''}
            </div>
          `).join('')}
        </body>
        </html>
      `;

      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      
      link.setAttribute('href', url);
      link.setAttribute('download', `full-report-${dynamicChecklist.vehicleNumber}-${formatDate(dynamicChecklist.date).replace(/\//g, '-')}.html`);
      link.style.visibility = 'hidden';
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`Full report for ${dynamicChecklist.vehicleNumber} generated successfully!`);
    } catch (error) {
      console.error('Report generation error:', error);
      toast.error('Failed to generate full report');
    }
  };

  const handleEditItem = (itemId: string) => {
    setEditingItem(itemId);
  };

  const handleSaveItem = (itemId: string, newNotes: string, newStatus: ChecklistItem['status']) => {
    console.log('Saving item:', itemId, 'with status:', newStatus, 'and notes:', newNotes);
    
    try {
      const updatedChecklist = checklistService.updateChecklistItem(dynamicChecklist.vehicleId, itemId, {
        status: newStatus,
        notes: newNotes
      });
      
      if (updatedChecklist) {
        console.log('Updated checklist received from service:', updatedChecklist);
        setDynamicChecklist(updatedChecklist);
        
        // Immediately notify parent of the update
        notifyParentUpdate(updatedChecklist);
        
        toast.success('Checklist item updated successfully!');
      } else {
        console.error('No updated checklist returned from service');
        toast.error('Failed to update checklist item');
      }
    } catch (error) {
      console.error('Error updating checklist item:', error);
      toast.error('Failed to update checklist item');
    }
    
    setEditingItem(null);
  };

  const handleCancelEdit = () => {
    setEditingItem(null);
  };

  const toggleItemStatus = (itemId: string) => {
    console.log('Toggling status for item:', itemId);
    
    try {
      const updatedChecklist = checklistService.toggleItemStatus(dynamicChecklist.vehicleId, itemId);
      
      if (updatedChecklist) {
        console.log('Status toggled, updated checklist:', updatedChecklist);
        setDynamicChecklist(updatedChecklist);
        
        // Immediately notify parent of the update
        notifyParentUpdate(updatedChecklist);
      } else {
        console.error('No updated checklist returned from toggle');
        toast.error('Failed to update item status');
      }
    } catch (error) {
      console.error('Error toggling item status:', error);
      toast.error('Failed to update item status');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-5xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <span>Safety Checklist Details - {dynamicChecklist.vehicleNumber}</span>
            {focusOnIssues && dynamicChecklist.issueItems > 0 && (
              <Badge variant="destructive" className="ml-2">
                {dynamicChecklist.issueItems} issue{dynamicChecklist.issueItems !== 1 ? 's' : ''} need attention
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Header Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center space-x-2">
              <Car className="w-4 h-4 text-gray-500" />
              <div>
                <p className="text-sm text-gray-600">Vehicle</p>
                <p className="font-medium">{dynamicChecklist.vehicleNumber}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <User className="w-4 h-4 text-gray-500" />
              <div>
                <p className="text-sm text-gray-600">Driver</p>
                <p className="font-medium">{dynamicChecklist.driver}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Route className="w-4 h-4 text-gray-500" />
              <div>
                <p className="text-sm text-gray-600">Route</p>
                <p className="font-medium">{dynamicChecklist.route}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-gray-500" />
              <div>
                <p className="text-sm text-gray-600">Date</p>
                <p className="font-medium">{formatDate(dynamicChecklist.date)}</p>
              </div>
            </div>
          </div>

          {/* Status and Statistics */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center space-x-6">
              <div className="flex items-center space-x-2">
                {getStatusIcon(dynamicChecklist.overallStatus)}
                <Badge className={getStatusColor(dynamicChecklist.overallStatus)}>
                  {getStatusText(dynamicChecklist.overallStatus)}
                </Badge>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Completion</p>
                <p className="text-2xl font-bold text-blue-600">{dynamicChecklist.completionPercentage}%</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Issues</p>
                <p className={`text-2xl font-bold ${dynamicChecklist.issueItems === 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {dynamicChecklist.issueItems}
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-green-600">{dynamicChecklist.completedItems}</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Total</p>
                <p className="text-2xl font-bold text-gray-600">{dynamicChecklist.totalItems}</p>
              </div>
            </div>
            <div className="flex space-x-2">
              <Button variant="outline" onClick={handleDownloadChecklist}>
                <Download className="w-4 h-4 mr-2" />
                Download CSV
              </Button>
              <Button onClick={handleViewFullReport}>
                <ExternalLink className="w-4 h-4 mr-2" />
                Full Report
              </Button>
            </div>
          </div>

          {/* Checklist Items by Category */}
          <div className="space-y-4">
            {Object.entries(groupedItems).map(([category, items]) => (
              <Card key={category}>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center justify-between">
                    <span>{category} ({items.filter(i => i.status === 'completed').length}/{items.length} completed)</span>
                    <div className="flex space-x-1">
                      {items.some(i => i.status === 'issue') && (
                        <Badge variant="destructive" className="text-xs">
                          {items.filter(i => i.status === 'issue').length} issue{items.filter(i => i.status === 'issue').length !== 1 ? 's' : ''}
                        </Badge>
                      )}
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        ref={(el) => { issueItemRefs.current[item.id] = el; }}
                      >
                        <ChecklistItemRow
                          item={item}
                          isEditing={editingItem === item.id}
                          onEdit={() => handleEditItem(item.id)}
                          onSave={handleSaveItem}
                          onCancel={handleCancelEdit}
                          onToggleStatus={() => toggleItemStatus(item.id)}
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

interface ChecklistItemRowProps {
  item: ChecklistItem;
  isEditing: boolean;
  onEdit: () => void;
  onSave: (itemId: string, notes: string, status: ChecklistItem['status']) => void;
  onCancel: () => void;
  onToggleStatus: () => void;
}

const ChecklistItemRow = ({ item, isEditing, onEdit, onSave, onCancel, onToggleStatus }: ChecklistItemRowProps) => {
  const [editNotes, setEditNotes] = useState(item.notes);
  const [editStatus, setEditStatus] = useState(item.status);

  const handleSave = () => {
    onSave(item.id, editNotes, editStatus);
  };

  const handleCancel = () => {
    setEditNotes(item.notes);
    setEditStatus(item.status);
    onCancel();
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'issue': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isEditing) {
    return (
      <div className="p-4 border-2 border-blue-200 rounded-lg bg-blue-50">
        <div className="space-y-3">
          <div>
            <p className="font-medium mb-2">{item.item}</p>
            <div className="flex items-center space-x-4 mb-3">
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  name={`status-${item.id}`}
                  checked={editStatus === 'completed'}
                  onChange={() => setEditStatus('completed')}
                  className="text-green-600"
                />
                <span className="text-sm">Completed</span>
              </label>
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  name={`status-${item.id}`}
                  checked={editStatus === 'issue'}
                  onChange={() => setEditStatus('issue')}
                  className="text-red-600"
                />
                <span className="text-sm">Issue</span>
              </label>
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  name={`status-${item.id}`}
                  checked={editStatus === 'pending'}
                  onChange={() => setEditStatus('pending')}
                  className="text-yellow-600"
                />
                <span className="text-sm">Pending</span>
              </label>
            </div>
            <Input
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              placeholder="Enter notes..."
              className="mb-2"
            />
          </div>
          <div className="flex space-x-2">
            <Button size="sm" onClick={handleSave}>
              <Save className="w-3 h-3 mr-1" />
              Save
            </Button>
            <Button size="sm" variant="outline" onClick={handleCancel}>
              <X className="w-3 h-3 mr-1" />
              Cancel
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-center justify-between p-3 border rounded-lg hover:border-gray-300 transition-colors ${
      item.status === 'issue' ? 'border-red-200 bg-red-50' : 
      item.status === 'completed' ? 'border-green-200 bg-green-50' : 
      'border-yellow-200 bg-yellow-50'
    }`}>
      <div className="flex items-center space-x-3 flex-1">
        <button onClick={onToggleStatus} className="flex-shrink-0">
          {item.status === 'completed' ? (
            <CheckCircle className="w-5 h-5 text-green-600 hover:text-green-700" />
          ) : item.status === 'issue' ? (
            <XCircle className="w-5 h-5 text-red-600 hover:text-red-700" />
          ) : (
            <Clock className="w-5 h-5 text-yellow-600 hover:text-yellow-700" />
          )}
        </button>
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <p className="font-medium">{item.item}</p>
            {item.isRequired && (
              <Badge variant="outline" className="text-xs">Required</Badge>
            )}
          </div>
          {item.notes && (
            <p className="text-sm text-gray-600">{item.notes}</p>
          )}
          {item.lastUpdated && (
            <p className="text-xs text-gray-500">Updated: {formatDate(item.lastUpdated)}</p>
          )}
        </div>
      </div>
      <div className="flex items-center space-x-2">
        <Badge className={getPriorityColor(item.priority)} variant="outline">
          {item.priority}
        </Badge>
        <Badge className={getStatusColor(item.status)}>
          {item.status === 'completed' ? 'Passed' : item.status === 'issue' ? 'Issue' : 'Pending'}
        </Badge>
        <Button size="sm" variant="ghost" onClick={onEdit}>
          <Edit className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
};
