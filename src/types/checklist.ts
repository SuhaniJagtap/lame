
export interface ChecklistItem {
  id: string;
  category: string;
  item: string;
  status: 'completed' | 'issue' | 'pending';
  notes: string;
  isRequired: boolean;
  priority: 'high' | 'medium' | 'low';
  lastUpdated?: string;
  updatedBy?: string;
}

export interface VehicleChecklist {
  vehicleId: string;
  vehicleNumber: string;
  driver: string;
  route: string;
  date: string;
  items: ChecklistItem[];
  overallStatus: 'completed' | 'in_progress' | 'pending' | 'issues_found';
  completionPercentage: number;
  totalItems: number;
  completedItems: number;
  issueItems: number;
  pendingItems: number;
  lastModified: string;
  createdBy?: string;
  notes?: string;
}

export interface ChecklistTemplate {
  id: string;
  name: string;
  description: string;
  vehicleType?: string;
  items: Omit<ChecklistItem, 'id' | 'status' | 'notes' | 'lastUpdated' | 'updatedBy'>[];
}
