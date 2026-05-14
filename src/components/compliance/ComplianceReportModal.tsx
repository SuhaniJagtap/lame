import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown,
  FileText,
  Calendar,
  Users,
  Car,
  Download,
  BarChart3
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  ComposedChart
} from 'recharts';
import { ComplianceDocument } from '@/hooks/useComplianceDocuments';
import { VehicleChecklist } from '@/types/checklist';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import { toast } from 'sonner';

interface ComplianceReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  documents: ComplianceDocument[];
  checklists: VehicleChecklist[];
}

export const ComplianceReportModal: React.FC<ComplianceReportModalProps> = ({
  isOpen,
  onClose,
  documents,
  checklists
}) => {
  // Calculate document statistics
  const documentStats = {
    total: documents.length,
    expired: documents.filter(doc => doc.status === 'expired').length,
    expiringSoon: documents.filter(doc => doc.status === 'expiring_soon').length,
    valid: documents.filter(doc => doc.status === 'valid').length,
  };

  // Calculate checklist statistics
  const checklistStats = {
    totalVehicles: checklists.length,
    completed: checklists.filter(c => c.overallStatus === 'completed').length,
    inProgress: checklists.filter(c => c.overallStatus === 'in_progress').length,
    issuesFound: checklists.filter(c => c.overallStatus === 'issues_found').length,
    pending: checklists.filter(c => c.overallStatus === 'pending').length,
    totalIssues: checklists.reduce((sum, c) => sum + c.issueItems, 0),
    avgCompletion: checklists.length > 0 ? 
      Math.round(checklists.reduce((sum, c) => sum + c.completionPercentage, 0) / checklists.length) : 0
  };

  // Calculate overall compliance score
  const overallScore = documents.length > 0 ? 
    Math.round(((documentStats.valid + (checklistStats.completed / checklistStats.totalVehicles * documents.length)) / (documents.length * 2)) * 100) : 
    checklistStats.totalVehicles > 0 ? Math.round((checklistStats.completed / checklistStats.totalVehicles) * 100) : 100;

  // Document type breakdown
  const documentTypes = documents.reduce((acc, doc) => {
    const formattedType = doc.type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    acc[formattedType] = (acc[formattedType] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Risk assessment
  const highRiskFactors = [];
  if (documentStats.expired > 0) highRiskFactors.push(`${documentStats.expired} expired documents`);
  if (documentStats.expiringSoon > 3) highRiskFactors.push(`${documentStats.expiringSoon} documents expiring soon`);
  if (checklistStats.totalIssues > 5) highRiskFactors.push(`${checklistStats.totalIssues} safety issues identified`);
  if (checklistStats.pending > 2) highRiskFactors.push(`${checklistStats.pending} pending inspections`);

  const riskLevel = highRiskFactors.length === 0 ? 'Low' : 
                  highRiskFactors.length <= 2 ? 'Medium' : 'High';

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'Low': return 'text-green-600 bg-green-100';
      case 'Medium': return 'text-yellow-600 bg-yellow-100';
      case 'High': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const generateReportDate = new Date().toLocaleDateString();

  // Chart data preparation
  const documentStatusData = [
    { name: 'Valid', value: documentStats.valid, color: '#10b981' },
    { name: 'Expiring Soon', value: documentStats.expiringSoon, color: '#f59e0b' },
    { name: 'Expired', value: documentStats.expired, color: '#ef4444' }
  ].filter(item => item.value > 0);

  const checklistStatusData = [
    { name: 'Completed', value: checklistStats.completed, color: '#10b981' },
    { name: 'In Progress', value: checklistStats.inProgress, color: '#3b82f6' },
    { name: 'Issues Found', value: checklistStats.issuesFound, color: '#ef4444' },
    { name: 'Pending', value: checklistStats.pending, color: '#f59e0b' }
  ].filter(item => item.value > 0);

  // Fix document type data structure for pie chart
  const documentTypeData = Object.entries(documentTypes).map(([type, count]) => ({
    name: type,
    value: count,
    color: `hsl(${Math.floor(Math.random() * 360)}, 70%, 50%)`
  }));

  const complianceOverTimeData = [
    { month: 'Jan', compliance: 85, documents: 45, issues: 8 },
    { month: 'Feb', compliance: 88, documents: 47, issues: 6 },
    { month: 'Mar', compliance: 82, documents: 49, issues: 12 },
    { month: 'Apr', compliance: 90, documents: 51, issues: 5 },
    { month: 'May', compliance: 87, documents: 48, issues: 9 },
    { month: 'Jun', compliance: overallScore, documents: documents.length, issues: checklistStats.totalIssues }
  ];

  const vehiclePerformanceData = checklists.slice(0, 10).map(checklist => ({
    vehicle: checklist.vehicleNumber,
    completion: checklist.completionPercentage,
    issues: checklist.issueItems
  }));

  const RADIAN = Math.PI / 180;
  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    if (percent < 0.05) return null;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" fontSize="12" fontWeight="bold">
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  const captureChartAsImage = async (chartId: string): Promise<string | null> => {
    try {
      const chartElement = document.getElementById(chartId);
      if (!chartElement) {
        console.warn(`Chart element with ID ${chartId} not found`);
        return null;
      }

      const canvas = await html2canvas(chartElement, {
        backgroundColor: '#ffffff',
        scale: 2,
        logging: false,
        useCORS: true,
        allowTaint: true,
        height: chartElement.offsetHeight,
        width: chartElement.offsetWidth
      });

      return canvas.toDataURL('image/png', 0.8);
    } catch (error) {
      console.error(`Error capturing chart ${chartId}:`, error);
      return null;
    }
  };

  const handleExportPDF = async () => {
    try {
      console.log('Starting enhanced PDF export with charts...');
      toast.info('Generating PDF with charts... This may take a moment.');
      
      // Capture all charts as images
      const chartImages = {
        documentStatus: await captureChartAsImage('document-status-chart'),
        checklistStatus: await captureChartAsImage('checklist-status-chart'),
        documentTypes: await captureChartAsImage('document-types-chart'),
        complianceTrend: await captureChartAsImage('compliance-trend-chart'),
        vehiclePerformance: await captureChartAsImage('vehicle-performance-chart')
      };

      const pdf = new jsPDF();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      let currentY = 20;
      
      // Helper function to add new page if needed
      const checkPageBreak = (requiredHeight: number) => {
        if (currentY + requiredHeight > pageHeight - 20) {
          pdf.addPage();
          currentY = 20;
        }
      };

      // Helper function to add chart image
      const addChartImage = (imageData: string | null, title: string, height: number = 120) => {
        if (imageData) {
          checkPageBreak(height + 20);
          
          // Add chart title
          pdf.setFontSize(14);
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(41, 37, 36);
          pdf.text(title, 20, currentY);
          currentY += 15;
          
          // Add chart image
          const chartWidth = pageWidth - 40;
          const chartHeight = height;
          
          pdf.addImage(imageData, 'PNG', 20, currentY, chartWidth, chartHeight);
          currentY += chartHeight + 15;
        }
      };
      
      // Title Section
      pdf.setFontSize(24);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(41, 37, 36);
      pdf.text('Fleet Compliance Analytics Report', pageWidth / 2, currentY, { align: 'center' });
      currentY += 20;
      
      // Date and subtitle
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(120, 113, 108);
      pdf.text(`Generated on ${generateReportDate}`, pageWidth / 2, currentY, { align: 'center' });
      currentY += 25;
      
      // Executive Summary Section
      pdf.setFontSize(18);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(41, 37, 36);
      pdf.text('Executive Summary', 20, currentY);
      currentY += 15;
      
      // Key Metrics Table
      autoTable(pdf, {
        startY: currentY,
        head: [['Metric', 'Value', 'Status']],
        body: [
          ['Overall Compliance Score', `${overallScore}%`, overallScore >= 90 ? 'Excellent' : overallScore >= 70 ? 'Good' : 'Needs Attention'],
          ['Total Documents', documentStats.total.toString(), 'Active'],
          ['Vehicles Monitored', checklistStats.totalVehicles.toString(), 'Active'],
          ['Risk Level', riskLevel, riskLevel === 'Low' ? 'Good' : 'Monitor']
        ],
        theme: 'grid',
        headStyles: { fillColor: [59, 130, 246], textColor: 255 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        margin: { left: 20, right: 20 },
      });
      
      currentY = (pdf as any).lastAutoTable.finalY + 20;
      
      // Risk Factors Section
      if (highRiskFactors.length > 0) {
        checkPageBreak(40);
        pdf.setFontSize(16);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(239, 68, 68);
        pdf.text('Risk Factors Requiring Attention', 20, currentY);
        currentY += 15;
        
        autoTable(pdf, {
          startY: currentY,
          head: [['Risk Factor', 'Priority']],
          body: highRiskFactors.map(factor => [factor, 'High']),
          theme: 'grid',
          headStyles: { fillColor: [239, 68, 68], textColor: 255 },
          margin: { left: 20, right: 20 },
        });
        
        currentY = (pdf as any).lastAutoTable.finalY + 20;
      }

      // Document Status Chart
      if (documentStatusData.length > 0) {
        addChartImage(chartImages.documentStatus, 'Document Status Distribution');
        
        // Add accompanying data table
        autoTable(pdf, {
          startY: currentY,
          head: [['Status', 'Count', 'Percentage']],
          body: documentStatusData.map(item => [
            item.name,
            item.value.toString(),
            `${Math.round((item.value / documentStats.total) * 100)}%`
          ]),
          theme: 'striped',
          headStyles: { fillColor: [16, 185, 129], textColor: 255 },
          margin: { left: 20, right: 20 },
        });
        
        currentY = (pdf as any).lastAutoTable.finalY + 20;
      }

      // Safety Checklist Status Chart
      if (checklistStatusData.length > 0) {
        addChartImage(chartImages.checklistStatus, 'Safety Checklist Status Distribution');
        
        autoTable(pdf, {
          startY: currentY,
          head: [['Status', 'Vehicles', 'Percentage']],
          body: checklistStatusData.map(item => [
            item.name,
            item.value.toString(),
            `${Math.round((item.value / checklistStats.totalVehicles) * 100)}%`
          ]),
          theme: 'striped',
          headStyles: { fillColor: [59, 130, 246], textColor: 255 },
          margin: { left: 20, right: 20 },
        });
        
        currentY = (pdf as any).lastAutoTable.finalY + 20;
      }

      // Document Types Chart
      if (documentTypeData.length > 0) {
        addChartImage(chartImages.documentTypes, 'Document Types Distribution');
        
        autoTable(pdf, {
          startY: currentY,
          head: [['Document Type', 'Count', 'Percentage']],
          body: Object.entries(documentTypes).map(([type, count]) => [
            type,
            count.toString(),
            `${Math.round((count / documentStats.total) * 100)}%`
          ]),
          theme: 'grid',
          headStyles: { fillColor: [147, 51, 234], textColor: 255 },
          margin: { left: 20, right: 20 },
        });
        
        currentY = (pdf as any).lastAutoTable.finalY + 20;
      }

      // Compliance Trend Chart
      addChartImage(chartImages.complianceTrend, 'Compliance Trend Over Time');
      
      autoTable(pdf, {
        startY: currentY,
        head: [['Month', 'Compliance %', 'Documents', 'Issues', 'Trend']],
        body: complianceOverTimeData.map((data, index) => [
          data.month,
          `${data.compliance}%`,
          data.documents.toString(),
          data.issues.toString(),
          index > 0 ? (data.compliance > complianceOverTimeData[index - 1].compliance ? '↗ Improving' : 
                       data.compliance < complianceOverTimeData[index - 1].compliance ? '↘ Declining' : '→ Stable') : 'Baseline'
        ]),
        theme: 'striped',
        headStyles: { fillColor: [168, 85, 247], textColor: 255 },
        margin: { left: 20, right: 20 },
      });
      
      currentY = (pdf as any).lastAutoTable.finalY + 20;

      // Vehicle Performance Chart
      if (vehiclePerformanceData.length > 0) {
        addChartImage(chartImages.vehiclePerformance, 'Vehicle Safety Performance Analysis');
        
        autoTable(pdf, {
          startY: currentY,
          head: [['Vehicle', 'Completion %', 'Issues Found', 'Status']],
          body: vehiclePerformanceData.map(vehicle => [
            vehicle.vehicle,
            `${vehicle.completion}%`,
            vehicle.issues.toString(),
            vehicle.completion >= 90 ? 'Excellent' : vehicle.completion >= 70 ? 'Good' : 'Needs Attention'
          ]),
          theme: 'grid',
          headStyles: { fillColor: [34, 197, 94], textColor: 255 },
          margin: { left: 20, right: 20 },
        });
        
        currentY = (pdf as any).lastAutoTable.finalY + 25;
      }
      
      // Performance Insights
      checkPageBreak(80);
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(59, 130, 246);
      pdf.text('Key Performance Insights', 20, currentY);
      currentY += 15;
      
      const insights = [
        `${Math.round((checklistStats.completed / checklistStats.totalVehicles) * 100)}% of vehicles have completed safety inspections`,
        `Average inspection completion rate: ${checklistStats.avgCompletion}%`,
        `${checklistStats.totalIssues} safety issues identified across the fleet`,
        `Fleet maintains ${overallScore}% overall compliance score`
      ];
      
      autoTable(pdf, {
        startY: currentY,
        head: [['Performance Insight']],
        body: insights.map(insight => [insight]),
        theme: 'plain',
        headStyles: { fillColor: [219, 234, 254], textColor: [59, 130, 246] },
        styles: { fontSize: 11 },
        margin: { left: 20, right: 20 },
      });
      
      currentY = (pdf as any).lastAutoTable.finalY + 25;
      
      // Recommendations Section
      checkPageBreak(100);
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(16, 185, 129);
      pdf.text('Actionable Recommendations', 20, currentY);
      currentY += 15;
      
      const recommendations = [];
      if (documentStats.expired > 0) {
        recommendations.push(['High Priority', `Renew ${documentStats.expired} expired documents immediately`]);
      }
      if (documentStats.expiringSoon > 0) {
        recommendations.push(['Medium Priority', `Schedule renewal for ${documentStats.expiringSoon} documents expiring soon`]);
      }
      if (checklistStats.totalIssues > 0) {
        recommendations.push(['High Priority', `Address ${checklistStats.totalIssues} safety issues in vehicle inspections`]);
      }
      if (checklistStats.pending > 0) {
        recommendations.push(['Medium Priority', `Complete safety inspections for ${checklistStats.pending} pending vehicles`]);
      }
      if (overallScore >= 90) {
        recommendations.push(['Maintain', 'Excellent compliance maintained - continue current practices']);
      }
      
      if (recommendations.length > 0) {
        autoTable(pdf, {
          startY: currentY,
          head: [['Priority', 'Recommendation']],
          body: recommendations,
          theme: 'grid',
          headStyles: { fillColor: [16, 185, 129], textColor: 255 },
          styles: { fontSize: 11 },
          margin: { left: 20, right: 20 },
        });
        
        currentY = (pdf as any).lastAutoTable.finalY + 20;
      }
      
      // Footer
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'italic');
      pdf.setTextColor(120, 113, 108);
      pdf.text(`Fleet Compliance Analytics Report • Generated ${generateReportDate} • ${documentStats.total} documents • ${checklistStats.totalVehicles} vehicles`, 20, pageHeight - 15);
      
      // Save the PDF
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `fleet-compliance-report-${timestamp}.pdf`;
      pdf.save(filename);
      
      toast.success('Complete compliance report with charts downloaded successfully!');
      
    } catch (error) {
      console.error('Enhanced PDF export error:', error);
      toast.error('Failed to export PDF report with charts. Please try again.');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <BarChart3 className="w-5 h-5" />
            <span>Compliance Analytics Report</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Report Header */}
          <div className="text-center border-b pb-4">
            <h2 className="text-2xl font-bold">Fleet Compliance Analytics</h2>
            <p className="text-gray-600">Generated on {generateReportDate}</p>
          </div>

          {/* Executive Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <TrendingUp className="w-5 h-5" />
                <span>Executive Summary</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="text-center">
                  <div className="text-4xl font-bold text-blue-600">{overallScore}%</div>
                  <p className="text-sm text-gray-600">Overall Compliance Score</p>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-bold text-green-600">{documentStats.total}</div>
                  <p className="text-sm text-gray-600">Total Documents</p>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-bold text-purple-600">{checklistStats.totalVehicles}</div>
                  <p className="text-sm text-gray-600">Vehicles Monitored</p>
                </div>
              </div>
              
              <div className="flex items-center justify-center space-x-2 mb-4">
                <span className="text-sm font-medium">Risk Level:</span>
                <Badge className={getRiskColor(riskLevel)}>
                  {riskLevel} Risk
                </Badge>
              </div>

              {highRiskFactors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <h4 className="font-medium text-red-800 mb-2">Risk Factors:</h4>
                  <ul className="list-disc list-inside text-sm text-red-700 space-y-1">
                    {highRiskFactors.map((factor, index) => (
                      <li key={index}>{factor}</li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Document Status Chart */}
            {documentStatusData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Document Status Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div id="document-status-chart">
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={documentStatusData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={renderCustomizedLabel}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {documentStatusData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Checklist Status Chart */}
            {checklistStatusData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Safety Checklist Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div id="checklist-status-chart">
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={checklistStatusData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="value" fill="#3b82f6" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Document Types and Compliance Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Document Types - Pie Chart */}
            {documentTypeData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Document Types Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div id="document-types-chart">
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={documentTypeData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {documentTypeData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value, name) => [value, 'Documents']} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Compliance Trend */}
            <Card>
              <CardHeader>
                <CardTitle>Compliance Trend Over Time</CardTitle>
              </CardHeader>
              <CardContent>
                <div id="compliance-trend-chart">
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={complianceOverTimeData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="compliance" stroke="#3b82f6" strokeWidth={2} name="Compliance %" />
                      <Line type="monotone" dataKey="issues" stroke="#ef4444" strokeWidth={2} name="Issues" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Vehicle Performance Chart */}
          {vehiclePerformanceData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Vehicle Safety Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div id="vehicle-performance-chart">
                  <ResponsiveContainer width="100%" height={400}>
                    <ComposedChart data={vehiclePerformanceData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="vehicle" />
                      <YAxis yAxisId="left" domain={[0, 100]} />
                      <YAxis yAxisId="right" orientation="right" domain={[0, 'dataMax + 1']} />
                      <Tooltip />
                      <Legend />
                      <Bar yAxisId="left" dataKey="completion" fill="#10b981" name="Completion %" />
                      <Line yAxisId="right" type="monotone" dataKey="issues" stroke="#ef4444" strokeWidth={3} name="Issues" />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Document Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="w-5 h-5" />
                <span>Document Compliance Analysis</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center">
                  <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-green-600">{documentStats.valid}</div>
                  <p className="text-sm text-gray-600">Valid Documents</p>
                </div>
                <div className="text-center">
                  <AlertTriangle className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-yellow-600">{documentStats.expiringSoon}</div>
                  <p className="text-sm text-gray-600">Expiring Soon</p>
                </div>
                <div className="text-center">
                  <XCircle className="w-8 h-8 text-red-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-red-600">{documentStats.expired}</div>
                  <p className="text-sm text-gray-600">Expired</p>
                </div>
                <div className="text-center">
                  <Calendar className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-blue-600">{documentStats.total}</div>
                  <p className="text-sm text-gray-600">Total</p>
                </div>
              </div>

              {Object.keys(documentTypes).length > 0 && (
                <div>
                  <h4 className="font-medium mb-3">Document Types Breakdown:</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {Object.entries(documentTypes).map(([type, count]) => (
                      <div key={type} className="flex justify-between items-center bg-gray-50 rounded p-2">
                        <span className="text-sm">{type}</span>
                        <Badge variant="secondary">{count}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Safety Checklist Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Car className="w-5 h-5" />
                <span>Safety Checklist Performance</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center">
                  <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-green-600">{checklistStats.completed}</div>
                  <p className="text-sm text-gray-600">Completed</p>
                </div>
                <div className="text-center">
                  <AlertTriangle className="w-8 h-8 text-red-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-red-600">{checklistStats.issuesFound}</div>
                  <p className="text-sm text-gray-600">Issues Found</p>
                </div>
                <div className="text-center">
                  <TrendingUp className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-blue-600">{checklistStats.avgCompletion}%</div>
                  <p className="text-sm text-gray-600">Avg Completion</p>
                </div>
                <div className="text-center">
                  <XCircle className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-yellow-600">{checklistStats.totalIssues}</div>
                  <p className="text-sm text-gray-600">Total Issues</p>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-800 mb-2">Performance Insights:</h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• {Math.round((checklistStats.completed / checklistStats.totalVehicles) * 100)}% of vehicles have completed safety inspections</li>
                  <li>• Average inspection completion rate: {checklistStats.avgCompletion}%</li>
                  <li>• {checklistStats.totalIssues} safety issues require attention across the fleet</li>
                  {checklistStats.pending > 0 && <li>• {checklistStats.pending} vehicles have pending inspections</li>}
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Users className="w-5 h-5" />
                <span>Recommendations</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {documentStats.expired > 0 && (
                  <div className="flex items-start space-x-2 p-3 bg-red-50 border border-red-200 rounded">
                    <XCircle className="w-5 h-5 text-red-600 mt-0.5" />
                    <div>
                      <p className="font-medium text-red-800">Immediate Action Required</p>
                      <p className="text-sm text-red-700">Renew {documentStats.expired} expired documents immediately to maintain compliance.</p>
                    </div>
                  </div>
                )}
                
                {documentStats.expiringSoon > 0 && (
                  <div className="flex items-start space-x-2 p-3 bg-yellow-50 border border-yellow-200 rounded">
                    <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
                    <div>
                      <p className="font-medium text-yellow-800">Plan Ahead</p>
                      <p className="text-sm text-yellow-700">Schedule renewal for {documentStats.expiringSoon} documents expiring soon.</p>
                    </div>
                  </div>
                )}
                
                {checklistStats.totalIssues > 0 && (
                  <div className="flex items-start space-x-2 p-3 bg-orange-50 border border-orange-200 rounded">
                    <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5" />
                    <div>
                      <p className="font-medium text-orange-800">Safety Attention Needed</p>
                      <p className="text-sm text-orange-700">Address {checklistStats.totalIssues} safety issues identified in vehicle inspections.</p>
                    </div>
                  </div>
                )}
                
                {checklistStats.pending > 0 && (
                  <div className="flex items-start space-x-2 p-3 bg-blue-50 border border-blue-200 rounded">
                    <Calendar className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <p className="font-medium text-blue-800">Complete Inspections</p>
                      <p className="text-sm text-blue-700">Complete safety inspections for {checklistStats.pending} pending vehicles.</p>
                    </div>
                  </div>
                )}
                
                {overallScore >= 90 && (
                  <div className="flex items-start space-x-2 p-3 bg-green-50 border border-green-200 rounded">
                    <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                    <div>
                      <p className="font-medium text-green-800">Excellent Compliance</p>
                      <p className="text-sm text-green-700">Your fleet maintains excellent compliance standards. Continue current practices.</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Report Footer */}
          <div className="flex justify-between items-center pt-4 border-t">
            <p className="text-sm text-gray-500">
              Report generated on {generateReportDate} • {documentStats.total} documents • {checklistStats.totalVehicles} vehicles
            </p>
            <div className="flex space-x-2">
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
              <Button onClick={handleExportPDF}>
                <Download className="w-4 h-4 mr-2" />
                Export PDF
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
