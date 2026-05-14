import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { X, Filter } from 'lucide-react';

interface AuditLogFiltersProps {
  filters: {
    actionType: string;
    entityType: string;
    userName: string;
    dateFrom: string;
    dateTo: string;
  };
  onFiltersChange: (filters: any) => void;
  onClearFilters: () => void;
  actionTypes: string[];
  entityTypes: string[];
  userNames: string[];
}

export const AuditLogFilters: React.FC<AuditLogFiltersProps> = ({
  filters,
  onFiltersChange,
  onClearFilters,
  actionTypes,
  entityTypes,
  userNames
}) => {
  const hasActiveFilters = Object.values(filters).some(value => value !== '' && value !== 'all');
  const activeFilterCount = Object.values(filters).filter(value => value !== '' && value !== 'all').length;

  const handleFilterChange = (key: string, value: string) => {
    // Convert 'all' back to empty string for filtering logic
    const filterValue = value === 'all' ? '' : value;
    onFiltersChange({
      ...filters,
      [key]: filterValue
    });
  };

  const handleDateChange = (key: string, value: string) => {
    onFiltersChange({
      ...filters,
      [key]: value
    });
  };

  return (
    <Card className="mb-6">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-600" />
            <span className="font-medium">Filter Audit Logs</span>
            {hasActiveFilters && (
              <Badge variant="secondary" className="ml-2">
                {activeFilterCount} filter{activeFilterCount !== 1 ? 's' : ''} active
              </Badge>
            )}
          </div>
          {hasActiveFilters && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onClearFilters}
              className="text-red-600 hover:text-red-700"
            >
              <X className="w-4 h-4 mr-1" />
              Clear All
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Action Type
            </label>
            <Select 
              value={filters.actionType || 'all'} 
              onValueChange={(value) => handleFilterChange('actionType', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All actions" />
              </SelectTrigger>
              <SelectContent className="bg-white border shadow-lg z-50">
                <SelectItem value="all">All actions</SelectItem>
                {actionTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Entity Type
            </label>
            <Select 
              value={filters.entityType || 'all'} 
              onValueChange={(value) => handleFilterChange('entityType', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All entities" />
              </SelectTrigger>
              <SelectContent className="bg-white border shadow-lg z-50">
                <SelectItem value="all">All entities</SelectItem>
                {entityTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              User
            </label>
            <Select 
              value={filters.userName || 'all'} 
              onValueChange={(value) => handleFilterChange('userName', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All users" />
              </SelectTrigger>
              <SelectContent className="bg-white border shadow-lg z-50">
                <SelectItem value="all">All users</SelectItem>
                {userNames.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              From Date
            </label>
            <input
              type="date"
              value={filters.dateFrom || ''}
              onChange={(e) => handleDateChange('dateFrom', e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              To Date
            </label>
            <input
              type="date"
              value={filters.dateTo || ''}
              onChange={(e) => handleDateChange('dateTo', e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              min={filters.dateFrom || undefined}
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-4 pt-3 border-t">
            <div className="flex flex-wrap gap-2">
              {filters.actionType && (
                <Badge variant="outline" className="flex items-center gap-1">
                  Action: {filters.actionType}
                  <X 
                    className="w-3 h-3 cursor-pointer hover:text-red-600" 
                    onClick={() => handleFilterChange('actionType', 'all')}
                  />
                </Badge>
              )}
              {filters.entityType && (
                <Badge variant="outline" className="flex items-center gap-1">
                  Entity: {filters.entityType}
                  <X 
                    className="w-3 h-3 cursor-pointer hover:text-red-600" 
                    onClick={() => handleFilterChange('entityType', 'all')}
                  />
                </Badge>
              )}
              {filters.userName && (
                <Badge variant="outline" className="flex items-center gap-1">
                  User: {filters.userName}
                  <X 
                    className="w-3 h-3 cursor-pointer hover:text-red-600" 
                    onClick={() => handleFilterChange('userName', 'all')}
                  />
                </Badge>
              )}
              {filters.dateFrom && (
                <Badge variant="outline" className="flex items-center gap-1">
                  From: {filters.dateFrom}
                  <X 
                    className="w-3 h-3 cursor-pointer hover:text-red-600" 
                    onClick={() => handleDateChange('dateFrom', '')}
                  />
                </Badge>
              )}
              {filters.dateTo && (
                <Badge variant="outline" className="flex items-center gap-1">
                  To: {filters.dateTo}
                  <X 
                    className="w-3 h-3 cursor-pointer hover:text-red-600" 
                    onClick={() => handleDateChange('dateTo', '')}
                  />
                </Badge>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
