import React from 'react';
import { usePaginatedLeads } from '../../hooks/usePaginatedLeads';
import AdminDashboard from '../crm/AdminDashboard';
import EmployeeDashboard from '../crm/EmployeeDashboard';
import TeamLeadDashboard from '../crm/TeamLeadDashboard';

interface PaginatedLeadsExampleProps {
  userRole: 'admin' | 'employee' | 'team_lead';
  userId: string;
  teamMembers?: any[];
  analytics?: any;
  onApproveLead?: (leadId: string) => void;
  onRejectLead?: (leadId: string) => void;
  onViewLead?: (lead: any) => void;
  onEditLead?: (lead: any) => void;
  onUpdateLead?: (leadId: string, updatedData: any) => Promise<void>;
  onCreateLead?: (leadData: any) => Promise<void>;
  onCreateEmployee?: (employeeData: any) => void;
  onAssignLeads?: (leadIds: string[], assigneeId: string, notes?: string) => Promise<void>;
  onUnassignLeads?: (leadIds: string[], unassigneeId: string, notes?: string) => Promise<void>;
  onDeleteLead?: (leadId: string) => void;
  onRefreshLeads?: () => Promise<void>;
  onSubmitCallReview?: (leadId: string, reviewData: any) => void;
  onRequestLead?: () => void;
}

const PaginatedLeadsExample: React.FC<PaginatedLeadsExampleProps> = ({
  userRole,
  userId,
  teamMembers = [],
  analytics = {
    totalLeads: 0,
    newLeads: 0,
    qualifiedLeads: 0,
    contactedLeads: 0,
    lostLeads: 0,
    pendingLeads: 0,
    totalValue: 0,
    conversionRate: 0
  },
  onApproveLead,
  onRejectLead,
  onViewLead,
  onEditLead,
  onUpdateLead,
  onCreateLead,
  onCreateEmployee,
  onAssignLeads,
  onUnassignLeads,
  onDeleteLead,
  onRefreshLeads,
  onSubmitCallReview,
  onRequestLead
}) => {
  const {
    leads,
    pagination,
    filters,
    isLoading,
    error,
    handlePageChange,
    handleLimitChange,
    handleSearchChange,
    handleStatusChange,
    handleLeadTypeChange,
    handleSortByChange,
    handleSortOrderChange,
    handleClearFilters,
    refetch
  } = usePaginatedLeads({
    userId,
    isAdmin: userRole === 'admin',
    initialLimit: 100 // Default to 100 as requested
  });

  // Handle refresh by refetching data
  const handleRefresh = async () => {
    await refetch();
    onRefreshLeads?.();
  };

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <h3 className="text-red-800 font-semibold">Error Loading Leads</h3>
        <p className="text-red-600">{error}</p>
        <button 
          onClick={refetch}
          className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  // Render appropriate dashboard based on user role
  switch (userRole) {
    case 'admin':
      return (
        <AdminDashboard
          leads={leads}
          pagination={pagination}
          filters={filters}
          analytics={analytics}
          teamMembers={teamMembers}
          currentUserId={userId}
          isLoading={isLoading}
          onApproveLead={onApproveLead}
          onRejectLead={onRejectLead}
          onViewLead={onViewLead}
          onEditLead={onEditLead}
          onUpdateLead={onUpdateLead}
          onCreateLead={onCreateLead}
          onCreateEmployee={onCreateEmployee}
          onAssignLeads={onAssignLeads}
          onUnassignLeads={onUnassignLeads}
          onDeleteLead={onDeleteLead}
          onRefreshLeads={handleRefresh}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
          onSearchChange={handleSearchChange}
          onStatusChange={handleStatusChange}
          onLeadTypeChange={handleLeadTypeChange}
          onSortByChange={handleSortByChange}
          onSortOrderChange={handleSortOrderChange}
          onClearFilters={handleClearFilters}
        />
      );

    case 'team_lead':
      return (
        <TeamLeadDashboard
          leads={leads}
          pagination={pagination}
          filters={filters}
          currentUser={{ id: userId, username: 'Team Lead', email: '' }}
          teamMembers={teamMembers}
          isLoading={isLoading}
          onAssignLeads={onAssignLeads}
          onUnassignLeads={onUnassignLeads}
          onViewLead={onViewLead}
          onEditLead={onEditLead}
          onUpdateLead={onUpdateLead}
          onSubmitCallReview={onSubmitCallReview}
          onRequestLead={onRequestLead}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
          onSearchChange={handleSearchChange}
          onStatusChange={handleStatusChange}
          onLeadTypeChange={handleLeadTypeChange}
          onSortByChange={handleSortByChange}
          onSortOrderChange={handleSortOrderChange}
          onClearFilters={handleClearFilters}
        />
      );

    case 'employee':
      return (
        <EmployeeDashboard
          leads={leads}
          pagination={pagination}
          filters={filters}
          currentUser={{ name: 'Employee', id: userId, email: '' }}
          isLoading={isLoading}
          onRequestLead={onRequestLead}
          onViewLead={onViewLead}
          onEditLead={onEditLead}
          onUpdateLead={onUpdateLead}
          onSubmitCallReview={onSubmitCallReview}
          teamMembers={teamMembers}
          onAssignLeads={onAssignLeads}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
          onSearchChange={handleSearchChange}
          onStatusChange={handleStatusChange}
          onLeadTypeChange={handleLeadTypeChange}
          onSortByChange={handleSortByChange}
          onSortOrderChange={handleSortOrderChange}
          onClearFilters={handleClearFilters}
        />
      );

    default:
      return <div>Invalid user role</div>;
  }
};

export default PaginatedLeadsExample;
