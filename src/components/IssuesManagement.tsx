import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertTriangle, Calendar, User, Truck, Search, Filter, CheckCircle2, Clock, AlertCircle, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { NewIssueModal } from '@/components/NewIssueModal';
import { useIssues } from '@/hooks/useIssues';

// Remove interface as it's now imported from the hook

const priorityColors = {
  critical: 'bg-red-100 text-red-800',
  high: 'bg-orange-100 text-orange-800',
  medium: 'bg-yellow-100 text-yellow-800',
  low: 'bg-green-100 text-green-800'
};

const statusColors = {
  open: 'bg-red-100 text-red-800',
  in_progress: 'bg-blue-100 text-blue-800',
  resolved: 'bg-green-100 text-green-800',
  closed: 'bg-gray-100 text-gray-800'
};

const statusIcons = {
  open: AlertCircle,
  in_progress: Clock,
  resolved: CheckCircle2,
  closed: CheckCircle2
};

export const IssuesManagement: React.FC = () => {
  const { issues, loading, updateIssue, fetchIssues } = useIssues();
  const [filteredIssues, setFilteredIssues] = useState<typeof issues>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [selectedIssue, setSelectedIssue] = useState<typeof issues[0] | null>(null);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isNewIssueModalOpen, setIsNewIssueModalOpen] = useState(false);
  const [updateData, setUpdateData] = useState({
    status: '',
    assigned_to: '',
    resolution_notes: ''
  });
  const navigate = useNavigate();

  useEffect(() => {
    filterIssues();
  }, [issues, searchTerm, statusFilter, priorityFilter]);

  const filterIssues = () => {
    let filtered = issues;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(issue =>
        issue.vehicle_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        issue.driver_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        issue.reporter_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        issue.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(issue => issue.status === statusFilter);
    }

    // Priority filter
    if (priorityFilter !== 'all') {
      filtered = filtered.filter(issue => issue.priority === priorityFilter);
    }

    setFilteredIssues(filtered);
  };

  const handleUpdateIssue = async () => {
    if (!selectedIssue) return;

    const updatedFields = {
      status: updateData.status || selectedIssue.status,
      assigned_to: updateData.assigned_to || selectedIssue.assigned_to,
      resolution_notes: updateData.resolution_notes || selectedIssue.resolution_notes,
    };

    const success = await updateIssue(selectedIssue.id, updatedFields);
    if (success) {
      setIsUpdateModalOpen(false);
      setSelectedIssue(null);
      setUpdateData({ status: '', assigned_to: '', resolution_notes: '' });
    }
  };

  const openUpdateModal = (issue: typeof issues[0]) => {
    setSelectedIssue(issue);
    setUpdateData({
      status: issue.status,
      assigned_to: issue.assigned_to || '',
      resolution_notes: issue.resolution_notes || ''
    });
    setIsUpdateModalOpen(true);
  };

  const handleIssueCreated = () => {
    fetchIssues(); // Refresh the issues list when a new issue is created
  };

  const getIssueTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      mechanical: 'Mechanical',
      electrical: 'Electrical',
      tire: 'Tire',
      fuel: 'Fuel System',
      safety: 'Safety',
      cargo: 'Cargo',
      documentation: 'Documentation',
      other: 'Other'
    };
    return labels[type] || type;
  };

  const getPriorityLabel = (priority: string) => {
    const labels: { [key: string]: string } = {
      critical: 'Critical',
      high: 'High',
      medium: 'Medium',
      low: 'Low'
    };
    return labels[priority] || priority;
  };

  const getStatusLabel = (status: string) => {
    const labels: { [key: string]: string } = {
      open: 'Open',
      in_progress: 'In Progress',
      resolved: 'Resolved',
      closed: 'Closed'
    };
    return labels[status] || status;
  };

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setPriorityFilter('all');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading issues...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Issues Management</h1>
          <p className="text-gray-600 mt-2">Track and manage reported vehicle issues</p>
        </div>
        <Button 
          className="flex items-center space-x-2"
          onClick={() => setIsNewIssueModalOpen(true)}
        >
          <Plus className="w-4 h-4" />
          <span>Report New Issue</span>
        </Button>
      </div>

      {/* Search and Filter Section */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col space-y-4 md:flex-row md:space-y-0 md:space-x-4">
            {/* Search Bar */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search by vehicle, driver, reporter, or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>

            {/* Priority Filter */}
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter by priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>

            {/* Clear Filters */}
            <Button 
              variant="outline" 
              onClick={clearFilters}
              className="flex items-center space-x-2"
            >
              <Filter className="w-4 h-4" />
              <span>Clear</span>
            </Button>
          </div>

          {/* Filter Summary */}
          {(searchTerm || statusFilter !== 'all' || priorityFilter !== 'all') && (
            <div className="mt-4 flex items-center space-x-2 text-sm text-gray-600">
              <span>Showing {filteredIssues.length} of {issues.length} issues</span>
              {searchTerm && (
                <Badge variant="secondary">Search: "{searchTerm}"</Badge>
              )}
              {statusFilter !== 'all' && (
                <Badge variant="secondary">Status: {getStatusLabel(statusFilter)}</Badge>
              )}
              {priorityFilter !== 'all' && (
                <Badge variant="secondary">Priority: {getPriorityLabel(priorityFilter)}</Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-8 h-8 text-blue-600" />
              <div>
                <p className="text-sm text-gray-600">Total Issues</p>
                <p className="text-2xl font-bold">{issues.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-8 h-8 text-red-600" />
              <div>
                <p className="text-sm text-gray-600">Open Issues</p>
                <p className="text-2xl font-bold">{issues.filter(i => i.status === 'open').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Clock className="w-8 h-8 text-yellow-600" />
              <div>
                <p className="text-sm text-gray-600">In Progress</p>
                <p className="text-2xl font-bold">{issues.filter(i => i.status === 'in_progress').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
              <div>
                <p className="text-sm text-gray-600">Resolved/Closed</p>
                <p className="text-2xl font-bold">{issues.filter(i => i.status === 'resolved' || i.status === 'closed').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Issues List */}
      <Card>
        <CardHeader>
          <CardTitle>All Issues</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredIssues.length === 0 ? (
              <div className="text-center py-12">
                {issues.length === 0 ? (
                  <>
                    <AlertTriangle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No issues found</h3>
                    <p className="text-gray-600 mb-4">No issues have been reported yet. Get started by reporting your first issue.</p>
                    <Button onClick={() => setIsNewIssueModalOpen(true)}>
                      <Plus className="w-4 h-4 mr-2" />
                      Report First Issue
                    </Button>
                  </>
                ) : (
                  <>
                    <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No issues found</h3>
                    <p className="text-gray-600 mb-4">Try adjusting your search criteria or clear the filters.</p>
                    <Button variant="outline" onClick={clearFilters}>
                      Clear Filters
                    </Button>
                  </>
                )}
              </div>
            ) : (
              filteredIssues.map((issue) => {
                const StatusIcon = statusIcons[issue.status as keyof typeof statusIcons];
                return (
                  <div key={issue.id} className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center space-x-3">
                          <StatusIcon className="w-5 h-5" />
                          <h3 className="font-semibold text-gray-900">
                            {getIssueTypeLabel(issue.issue_type)} - {issue.vehicle_id}
                          </h3>
                          <Badge className={priorityColors[issue.priority as keyof typeof priorityColors]}>
                            {getPriorityLabel(issue.priority)}
                          </Badge>
                          <Badge className={statusColors[issue.status as keyof typeof statusColors]}>
                            {getStatusLabel(issue.status)}
                          </Badge>
                        </div>
                        <div className="flex items-center space-x-4 text-sm text-gray-600">
                          <div className="flex items-center space-x-1">
                            <Truck className="w-4 h-4" />
                            <span>Driver: {issue.driver_name}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <User className="w-4 h-4" />
                            <span>Reporter: {issue.reporter_name}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Calendar className="w-4 h-4" />
                            <span>{new Date(issue.reported_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                      <Dialog open={isUpdateModalOpen && selectedIssue?.id === issue.id} onOpenChange={(open) => {
                        if (!open) {
                          setIsUpdateModalOpen(false);
                          setSelectedIssue(null);
                        }
                      }}>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" onClick={() => openUpdateModal(issue)}>
                            Update
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-md" aria-describedby="update-issue-description">
                          <DialogHeader>
                            <DialogTitle>Update Issue</DialogTitle>
                          </DialogHeader>
                          <p id="update-issue-description" className="sr-only">Update the status, assignee, or resolution notes for this issue.</p>
                          <div className="space-y-4">
                            <div>
                              <label className="text-sm font-medium">Status</label>
                              <Select value={updateData.status} onValueChange={(value) => setUpdateData(prev => ({ ...prev, status: value }))}>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="open">Open</SelectItem>
                                  <SelectItem value="in_progress">In Progress</SelectItem>
                                  <SelectItem value="resolved">Resolved</SelectItem>
                                  <SelectItem value="closed">Closed</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <label className="text-sm font-medium">Assigned To</label>
                              <Input
                                value={updateData.assigned_to}
                                onChange={(e) => setUpdateData(prev => ({ ...prev, assigned_to: e.target.value }))}
                                placeholder="Assign to technician"
                              />
                            </div>
                            <div>
                              <label className="text-sm font-medium">Resolution Notes</label>
                              <Textarea
                                value={updateData.resolution_notes}
                                onChange={(e) => setUpdateData(prev => ({ ...prev, resolution_notes: e.target.value }))}
                                placeholder="Add resolution notes..."
                                rows={3}
                              />
                            </div>
                            <div className="flex space-x-2 pt-4">
                              <Button variant="outline" onClick={() => setIsUpdateModalOpen(false)} className="flex-1">
                                Cancel
                              </Button>
                              <Button onClick={handleUpdateIssue} className="flex-1">
                                Update Issue
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>

                    <div className="mt-4">
                      <p className="text-gray-700 mb-4">{issue.description}</p>
                      {issue.assigned_to && (
                        <div className="text-sm text-gray-600 mb-2">
                          <strong>Assigned to:</strong> {issue.assigned_to}
                        </div>
                      )}
                      {issue.resolution_notes && (
                        <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                          <strong>Resolution Notes:</strong> {issue.resolution_notes}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* New Issue Modal */}
      <NewIssueModal
        isOpen={isNewIssueModalOpen}
        onClose={() => setIsNewIssueModalOpen(false)}
        onIssueCreated={handleIssueCreated}
      />
    </div>
  );
};
