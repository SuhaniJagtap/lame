import { ChecklistItem, VehicleChecklist, ChecklistTemplate } from '@/types/checklist';

// Default checklist templates based on vehicle types
const DEFAULT_TEMPLATES: ChecklistTemplate[] = [
  {
    id: 'standard-bus',
    name: 'Standard Bus Inspection',
    description: 'Complete safety checklist for standard passenger buses',
    vehicleType: 'bus',
    items: [
      {
        category: 'Exterior',
        item: 'Vehicle exterior inspection',
        isRequired: true,
        priority: 'high'
      },
      {
        category: 'Tires',
        item: 'Tire condition and pressure check',
        isRequired: true,
        priority: 'high'
      },
      {
        category: 'Engine',
        item: 'Engine oil level and condition',
        isRequired: true,
        priority: 'high'
      },
      {
        category: 'Brakes',
        item: 'Brake system functionality check',
        isRequired: true,
        priority: 'high'
      },
      {
        category: 'Safety',
        item: 'Emergency equipment verification',
        isRequired: true,
        priority: 'high'
      },
      {
        category: 'Documentation',
        item: 'Driver license and certification',
        isRequired: true,
        priority: 'medium'
      },
      {
        category: 'Registration',
        item: 'Vehicle registration and insurance',
        isRequired: true,
        priority: 'medium'
      },
      {
        category: 'Interior',
        item: 'Interior cleanliness and safety features',
        isRequired: true,
        priority: 'medium'
      },
      {
        category: 'Lights',
        item: 'All lights and indicators functionality',
        isRequired: true,
        priority: 'high'
      },
      {
        category: 'Communication',
        item: 'Radio and communication equipment',
        isRequired: false,
        priority: 'low'
      }
    ]
  }
];

class ChecklistService {
  private checklists: Map<string, VehicleChecklist> = new Map();
  private templates: ChecklistTemplate[] = DEFAULT_TEMPLATES;
  private readonly STORAGE_KEY = 'checklist_service_data';

  constructor() {
    this.loadFromStorage();
  }

  // Save data to localStorage
  private saveToStorage(): void {
    try {
      const data = {
        checklists: Array.from(this.checklists.entries()),
        templates: this.templates,
        timestamp: new Date().toISOString()
      };
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
      console.log('Checklist data saved to localStorage');
    } catch (error) {
      console.error('Failed to save checklist data to localStorage:', error);
    }
  }

  // Load data from localStorage
  private loadFromStorage(): void {
    try {
      const storedData = localStorage.getItem(this.STORAGE_KEY);
      if (storedData) {
        const data = JSON.parse(storedData);
        
        // Restore checklists
        if (data.checklists && Array.isArray(data.checklists)) {
          this.checklists = new Map(data.checklists);
          console.log('Loaded', this.checklists.size, 'checklists from localStorage');
        }
        
        // Restore templates (merge with defaults to ensure we have base templates)
        if (data.templates && Array.isArray(data.templates)) {
          // Keep default templates and add any custom ones
          const customTemplates = data.templates.filter(t => !DEFAULT_TEMPLATES.find(dt => dt.id === t.id));
          this.templates = [...DEFAULT_TEMPLATES, ...customTemplates];
          console.log('Loaded', this.templates.length, 'templates from localStorage');
        }
        
        console.log('Successfully restored checklist data from localStorage');
        return;
      }
    } catch (error) {
      console.error('Failed to load checklist data from localStorage:', error);
    }
    
    // If no stored data or error loading, initialize with sample data
    console.log('No stored data found, initializing with sample data');
    this.initializeSampleData();
  }

  // Generate a unique ID for checklist items
  private generateItemId(): string {
    return `item_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Calculate checklist statistics
  private calculateStats(items: ChecklistItem[]) {
    const totalItems = items.length;
    const completedItems = items.filter(item => item.status === 'completed').length;
    const issueItems = items.filter(item => item.status === 'issue').length;
    const pendingItems = items.filter(item => item.status === 'pending').length;
    
    const completionPercentage = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
    
    let overallStatus: VehicleChecklist['overallStatus'];
    if (issueItems > 0) {
      overallStatus = 'issues_found';
    } else if (completedItems === totalItems) {
      overallStatus = 'completed';
    } else if (completedItems > 0) {
      overallStatus = 'in_progress';
    } else {
      overallStatus = 'pending';
    }

    return {
      totalItems,
      completedItems,
      issueItems,
      pendingItems,
      completionPercentage,
      overallStatus
    };
  }

  // Parse uploaded file data
  async parseUploadedFile(file: File): Promise<ChecklistTemplate> {
    console.log('Parsing uploaded file:', file.name, file.type);
    
    try {
      const text = await file.text();
      
      if (file.type === 'application/json' || file.name.endsWith('.json')) {
        return this.parseJSONFile(text, file.name);
      } else if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
        return this.parseCSVFile(text, file.name);
      } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        // For Excel files, we'll treat them as CSV for now
        return this.parseCSVFile(text, file.name);
      } else {
        throw new Error('Unsupported file format. Please use JSON or CSV files.');
      }
    } catch (error) {
      console.error('Error parsing file:', error);
      throw new Error(`Failed to parse file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private parseJSONFile(content: string, fileName: string): ChecklistTemplate {
    try {
      const data = JSON.parse(content);
      
      // Handle different JSON structures
      if (data.template) {
        return this.validateTemplate({ ...data.template, id: this.generateTemplateId() });
      } else if (data.items && Array.isArray(data.items)) {
        return this.validateTemplate({
          id: this.generateTemplateId(),
          name: data.name || fileName.replace('.json', ''),
          description: data.description || 'Uploaded checklist template',
          vehicleType: data.vehicleType,
          items: data.items
        });
      } else {
        throw new Error('Invalid JSON structure. Expected template with items array.');
      }
    } catch (error) {
      throw new Error(`Invalid JSON format: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private parseCSVFile(content: string, fileName: string): ChecklistTemplate {
    try {
      const lines = content.split('\n').filter(line => line.trim());
      if (lines.length < 2) {
        throw new Error('CSV must have at least a header row and one data row');
      }

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const items: Omit<ChecklistItem, 'id' | 'status' | 'notes' | 'lastUpdated' | 'updatedBy'>[] = [];

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());
        if (values.length >= 2) {
          items.push({
            category: values[headers.indexOf('category')] || values[0] || 'General',
            item: values[headers.indexOf('item')] || values[1] || `Item ${i}`,
            isRequired: (values[headers.indexOf('required')] || 'true').toLowerCase() === 'true',
            priority: (values[headers.indexOf('priority')] || 'medium') as 'high' | 'medium' | 'low'
          });
        }
      }

      return this.validateTemplate({
        id: this.generateTemplateId(),
        name: fileName.replace(/\.(csv|xlsx|xls)$/, ''),
        description: 'Uploaded checklist template from CSV',
        items
      });
    } catch (error) {
      throw new Error(`CSV parsing error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private generateTemplateId(): string {
    return `template_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private validateTemplate(template: any): ChecklistTemplate {
    if (!template.name || !template.items || !Array.isArray(template.items)) {
      throw new Error('Template must have a name and items array');
    }

    if (template.items.length === 0) {
      throw new Error('Template must have at least one checklist item');
    }

    // Validate each item
    template.items.forEach((item: any, index: number) => {
      if (!item.category || !item.item) {
        throw new Error(`Item ${index + 1} must have category and item fields`);
      }
      
      // Set defaults for missing fields
      item.isRequired = item.isRequired !== undefined ? Boolean(item.isRequired) : true;
      item.priority = ['high', 'medium', 'low'].includes(item.priority) ? item.priority : 'medium';
    });

    return template as ChecklistTemplate;
  }

  // Add a new template and create checklists for existing vehicles
  addTemplate(template: ChecklistTemplate): void {
    console.log('Adding new template:', template.name);
    
    // Add to templates list
    this.templates.push(template);

    // Create sample checklists using this template for demo purposes
    this.createSampleChecklistsFromTemplate(template);
    
    // Save to localStorage
    this.saveToStorage();
  }

  private createSampleChecklistsFromTemplate(template: ChecklistTemplate): void {
    // Create 2-3 sample vehicles with this new template
    const sampleVehicles = [
      { id: `${template.id}-vehicle-1`, number: `UP-${Math.floor(Math.random() * 1000)}-${Math.floor(Math.random() * 9999)}`, driver: 'Sample Driver 1', route: 'Route X-1' },
      { id: `${template.id}-vehicle-2`, number: `MH-${Math.floor(Math.random() * 1000)}-${Math.floor(Math.random() * 9999)}`, driver: 'Sample Driver 2', route: 'Route Y-2' }
    ];

    sampleVehicles.forEach(vehicle => {
      const items: ChecklistItem[] = template.items.map(templateItem => ({
        id: this.generateItemId(),
        category: templateItem.category,
        item: templateItem.item,
        status: 'pending' as const,
        notes: '',
        isRequired: templateItem.isRequired,
        priority: templateItem.priority,
        lastUpdated: new Date().toISOString()
      }));

      const stats = this.calculateStats(items);
      
      const checklist: VehicleChecklist = {
        vehicleId: vehicle.id,
        vehicleNumber: vehicle.number,
        driver: vehicle.driver,
        route: vehicle.route,
        date: new Date().toISOString().split('T')[0],
        items,
        lastModified: new Date().toISOString(),
        ...stats
      };

      this.checklists.set(vehicle.id, checklist);
      console.log(`Created checklist for vehicle ${vehicle.number} using template ${template.name}`);
    });
  }

  // Process manual checklist creation
  createChecklistFromManualTemplate(templateData: Omit<ChecklistTemplate, 'id'>): ChecklistTemplate {
    const template: ChecklistTemplate = {
      ...templateData,
      id: this.generateTemplateId()
    };

    this.addTemplate(template);
    return template;
  }

  // Create a new checklist for a vehicle
  createChecklist(vehicleId: string, vehicleNumber: string, driver: string, route: string, templateId?: string): VehicleChecklist {
    console.log('Creating checklist for vehicle:', vehicleId);
    
    const template = this.templates.find(t => t.id === templateId) || this.templates[0];
    
    const items: ChecklistItem[] = template.items.map(templateItem => ({
      id: this.generateItemId(),
      category: templateItem.category,
      item: templateItem.item,
      status: 'pending' as const,
      notes: '',
      isRequired: templateItem.isRequired,
      priority: templateItem.priority,
      lastUpdated: new Date().toISOString()
    }));

    const stats = this.calculateStats(items);
    
    const checklist: VehicleChecklist = {
      vehicleId,
      vehicleNumber,
      driver,
      route,
      date: new Date().toISOString().split('T')[0],
      items,
      lastModified: new Date().toISOString(),
      ...stats
    };

    this.checklists.set(vehicleId, checklist);
    this.saveToStorage();
    console.log('Created checklist:', checklist);
    return checklist;
  }

  // Get checklist for a vehicle (create if doesn't exist)
  getChecklist(vehicleId: string, vehicleNumber?: string, driver?: string, route?: string): VehicleChecklist | null {
    console.log('Getting checklist for vehicle:', vehicleId);
    
    let checklist = this.checklists.get(vehicleId);
    
    if (!checklist && vehicleNumber && driver && route) {
      console.log('Checklist not found, creating new one...');
      checklist = this.createChecklist(vehicleId, vehicleNumber, driver, route);
    }
    
    if (checklist) {
      console.log('Returning checklist with', checklist.items.length, 'items');
    } else {
      console.log('No checklist found for vehicle:', vehicleId);
    }
    
    return checklist || null;
  }

  // Update a checklist item
  updateChecklistItem(vehicleId: string, itemId: string, updates: Partial<Pick<ChecklistItem, 'status' | 'notes'>>): VehicleChecklist | null {
    console.log('Updating checklist item:', { vehicleId, itemId, updates });
    
    const checklist = this.checklists.get(vehicleId);
    if (!checklist) {
      console.error('Checklist not found for vehicle:', vehicleId);
      return null;
    }

    const itemIndex = checklist.items.findIndex(item => item.id === itemId);
    if (itemIndex === -1) {
      console.error('Item not found:', itemId);
      return null;
    }

    console.log('Found item at index:', itemIndex, 'Current status:', checklist.items[itemIndex].status);

    // Create a deep copy of the checklist to ensure proper updates
    const updatedChecklist = {
      ...checklist,
      items: [...checklist.items],
      lastModified: new Date().toISOString()
    };

    // Update the specific item
    updatedChecklist.items[itemIndex] = {
      ...updatedChecklist.items[itemIndex],
      ...updates,
      lastUpdated: new Date().toISOString()
    };

    console.log('Updated item:', updatedChecklist.items[itemIndex]);

    // Recalculate stats based on updated items
    const stats = this.calculateStats(updatedChecklist.items);
    Object.assign(updatedChecklist, stats);

    // Save the updated checklist back to the map
    this.checklists.set(vehicleId, updatedChecklist);
    this.saveToStorage();
    
    console.log('Checklist updated successfully. New stats:', stats);
    console.log('Updated checklist stored in map:', this.checklists.get(vehicleId));
    
    return updatedChecklist;
  }

  // Toggle item status between completed and issue
  toggleItemStatus(vehicleId: string, itemId: string): VehicleChecklist | null {
    console.log('Toggling item status:', { vehicleId, itemId });
    
    const checklist = this.checklists.get(vehicleId);
    if (!checklist) {
      console.error('Checklist not found for toggle:', vehicleId);
      return null;
    }

    const item = checklist.items.find(item => item.id === itemId);
    if (!item) {
      console.error('Item not found for toggle:', itemId);
      return null;
    }

    console.log('Current item status:', item.status);
    const newStatus = item.status === 'completed' ? 'pending' : 'completed';
    console.log('New status will be:', newStatus);
    
    return this.updateChecklistItem(vehicleId, itemId, { status: newStatus });
  }

  // Get all checklists
  getAllChecklists(): VehicleChecklist[] {
    const allChecklists = Array.from(this.checklists.values());
    console.log('Getting all checklists, count:', allChecklists.length);
    return allChecklists;
  }

  // Get checklist summary for dashboard
  getChecklistSummary(vehicleId: string) {
    const checklist = this.checklists.get(vehicleId);
    if (!checklist) return null;

    return {
      vehicleId: checklist.vehicleId,
      vehicleNumber: checklist.vehicleNumber,
      driver: checklist.driver,
      route: checklist.route,
      date: checklist.date,
      overallStatus: checklist.overallStatus,
      completionPercentage: checklist.completionPercentage,
      issueItems: checklist.issueItems,
      totalItems: checklist.totalItems
    };
  }

  // Get available templates for completing checklists
  getAvailableTemplates(): ChecklistTemplate[] {
    return this.templates;
  }

  // Process completed checklist submission
  submitCompletedChecklist(completedChecklistData: {
    templateId: string;
    templateName: string;
    vehicleNumber: string;
    driver: string;
    route: string;
    items: ChecklistItem[];
    completedAt: string;
  }): VehicleChecklist {
    console.log('Submitting completed checklist:', completedChecklistData);
    
    const vehicleId = `submitted_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const stats = this.calculateStats(completedChecklistData.items);
    
    const checklist: VehicleChecklist = {
      vehicleId,
      vehicleNumber: completedChecklistData.vehicleNumber,
      driver: completedChecklistData.driver,
      route: completedChecklistData.route,
      date: new Date().toISOString().split('T')[0],
      items: completedChecklistData.items,
      lastModified: completedChecklistData.completedAt,
      createdBy: 'manual_submission',
      notes: `Completed using template: ${completedChecklistData.templateName}`,
      ...stats
    };

    this.checklists.set(vehicleId, checklist);
    this.saveToStorage();
    console.log('Completed checklist submitted successfully:', checklist);
    return checklist;
  }

  // Initialize with sample data for demo
  initializeSampleData() {
    console.log('Initializing sample data...');
    
    this.checklists.clear();
    
    const sampleVehicles = [
      { id: 'MH-02-CD-5678', number: 'MH-02-CD-5678', driver: 'Rajesh Kumar', route: 'Route A-1' },
      { id: 'KA-03-EF-9012', number: 'KA-03-EF-9012', driver: 'Priya Sharma', route: 'Route B-2' },
      { id: 'TN-04-GH-3456', number: 'TN-04-GH-3456', driver: 'Suresh Reddy', route: 'Route C-3' }
    ];

    sampleVehicles.forEach(vehicle => {
      const checklist = this.createChecklist(vehicle.id, vehicle.number, vehicle.driver, vehicle.route);
      
      if (vehicle.id === 'MH-02-CD-5678') {
        const driverDocItem = checklist.items.find(item => item.item.includes('Driver license'));
        if (driverDocItem) {
          this.updateChecklistItem(vehicle.id, driverDocItem.id, {
            status: 'issue',
            notes: 'License expires in 15 days - renewal required'
          });
        }
      }
      
      if (vehicle.id === 'KA-03-EF-9012') {
        const tireItem = checklist.items.find(item => item.item.includes('Tire condition'));
        if (tireItem) {
          this.updateChecklistItem(vehicle.id, tireItem.id, {
            status: 'issue',
            notes: 'Front left tire shows signs of wear - replacement recommended'
          });
        }
        
        const safetyItem = checklist.items.find(item => item.item.includes('Emergency equipment'));
        if (safetyItem) {
          this.updateChecklistItem(vehicle.id, safetyItem.id, {
            status: 'issue',
            notes: 'Fire extinguisher expired - needs immediate replacement'
          });
        }
      }
      
      checklist.items.forEach((item, index) => {
        if (index < 5 && item.status === 'pending' && !item.item.includes('Driver license') && !item.item.includes('Tire') && !item.item.includes('Emergency')) {
          this.updateChecklistItem(vehicle.id, item.id, {
            status: 'completed',
            notes: 'Inspection completed - no issues found'
          });
        }
      });
    });
    
    // Save initial sample data
    this.saveToStorage();
    console.log('Sample data initialized. Total checklists:', this.checklists.size);
  }

  // Debug method to check current state
  debugState() {
    console.log('=== CHECKLIST SERVICE DEBUG ===');
    console.log('Total checklists in memory:', this.checklists.size);
    console.log('Available templates:', this.templates.length);
    this.checklists.forEach((checklist, vehicleId) => {
      console.log(`Vehicle ${vehicleId}:`, {
        items: checklist.items.length,
        completed: checklist.completedItems,
        issues: checklist.issueItems,
        status: checklist.overallStatus,
        lastModified: checklist.lastModified
      });
    });
    console.log('=== END DEBUG ===');
  }

  // Clear all data (for testing purposes)
  clearAllData(): void {
    this.checklists.clear();
    this.templates = [...DEFAULT_TEMPLATES];
    localStorage.removeItem(this.STORAGE_KEY);
    console.log('All checklist data cleared');
  }
}

export const checklistService = new ChecklistService();
