import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import LeadTable from "./LeadTable";
import CallReviewForm from "./CallReviewForm";
import LeadTimeline from "./LeadTimeline";
import LeadDetailsModal from "./LeadDetailsModal";
import EditLeadModal from "./EditLeadModal";
import { Lead } from "./LeadCard";
import StatusBadge from "./StatusBadge";
import AssignLeadModal, { TeamMember } from "./AssignLeadModal";
import PaginationControls from "../common/PaginationControls";
import { Send, User, Phone, Target, CheckCircle, Settings, FileText, Image, ChevronDown } from "lucide-react";
import RefreshButton from "@/components/common/RefreshButton";
import EmailLibrary from "./EmailLibrary";
import ImagesDocuments from "./ImagesDocuments";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface EmployeeDashboardProps {
  leads: Lead[];
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    limit: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    nextPage: number | null;
    previousPage: number | null;
  };
  filters?: {
    search: string;
    status: string;
    leadType: string;
    sortBy: string;
    sortOrder: string;
  };
  currentUser: { name: string; id: string; email?: string };
  isLoading?: boolean;
  onRequestLead?: () => void;
  onViewLead?: (lead: Lead) => void;
  onEditLead?: (lead: Lead) => void;
  onUpdateLead?: (leadId: string, updatedData: Partial<Lead>) => Promise<void>;
  onSubmitCallReview?: (leadId: string, reviewData: Record<string, unknown>) => void;
  // Added for bulk-assign like Admin
  teamMembers?: TeamMember[];
  onAssignLeads?: (
    leadIds: string[],
    assigneeId: string,
    notes?: string
  ) => Promise<void>;
  onPageChange?: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  onSearchChange?: (search: string) => void;
  onStatusChange?: (status: string) => void;
  onLeadTypeChange?: (leadType: string) => void;
  onSortByChange?: (sortBy: string) => void;
  onSortOrderChange?: (sortOrder: string) => void;
  onClearFilters?: () => void;
}

const EmployeeDashboard = ({
  leads,
  pagination,
  filters,
  currentUser,
  isLoading = false,
  onRequestLead,
  onViewLead,
  onEditLead,
  onUpdateLead,
  onSubmitCallReview,
  teamMembers = [],
  onAssignLeads,
  onPageChange,
  onLimitChange,
  onSearchChange,
  onStatusChange,
  onLeadTypeChange,
  onSortByChange,
  onSortOrderChange,
  onClearFilters,
}: EmployeeDashboardProps) => {
  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  const [selectedLeadForReview, setSelectedLeadForReview] =
    useState<Lead | null>(null);
  const [selectedLeadForDetails, setSelectedLeadForDetails] =
    useState<Lead | null>(null);
  const [selectedLeadForEdit, setSelectedLeadForEdit] = useState<Lead | null>(
    null
  );
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showEmailLibrary, setShowEmailLibrary] = useState(false);
  const [showImagesDocuments, setShowImagesDocuments] = useState(false);

  // Debug: Log all data
  console.log("Debug - All leads:", leads);
  console.log("Debug - Current user:", currentUser);

  // When server-side pagination/filtering is provided, use leads as-is to keep counts in sync.
  // Fallback to local ownership filtering only if pagination is absent.
  const myLeads = pagination
    ? leads
    : leads.filter((lead) => {
        const createdById = lead.createdBy?.id;
        const ownerId = typeof lead.owner === 'object' ? lead.owner?.id : lead.owner;
        return createdById === currentUser?.id || ownerId === currentUser?.id;
      });

  console.log("Debug - My leads:", myLeads);
  
  const pendingLeads = myLeads.filter(
    (lead) => {
      const status = lead.status || lead.currentStatus || 'NEW';
      return status === "pending" || status === "NEW";
    }
  );
  const activeLeads = myLeads.filter(
    (lead) => {
      const status = lead.status || lead.currentStatus || 'NEW';
      return status !== "pending" &&
        status !== "lost" &&
        status !== "NOT_ATTENDED" &&
        status !== "DO_NOT_PICKUP" &&
        status !== "CLOSED" &&
        status !== "NOT_INTERESTED";
    }
  );

  // Debug logging for employee filtering
  console.log('EmployeeDashboard - Debug filtering:', {
    currentUserId: currentUser?.id,
    totalLeads: leads.length,
    myLeads: myLeads.length,
    pendingLeads: pendingLeads.length,
    activeLeads: activeLeads.length,
    sampleLeads: myLeads.slice(0, 3).map(lead => ({
      id: lead.id,
      name: lead.customerName || lead.name,
      createdBy: lead.createdBy?.id,
      owner: typeof lead.owner === 'object' ? lead.owner?.id : lead.owner,
      status: lead.status || lead.currentStatus
    }))
  });

  console.log("Debug - Active leads:", activeLeads);
  console.log("Debug - Pending leads:", pendingLeads);

  const recentLeads = myLeads
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    .slice(0, 3);

  const handleUpdateLead = async (
    leadId: string,
    updatedData: Partial<Lead>
  ) => {
    console.log('EmployeeDashboard - handleUpdateLead called:', { leadId, updatedData });
    try {
      await onUpdateLead?.(leadId, updatedData);
      console.log('EmployeeDashboard - Lead updated successfully');
    } catch (error) {
      console.error("EmployeeDashboard - Error updating lead:", error);
      throw error;
    }
  };

  const handleViewLead = (lead: Lead) => {
    setSelectedLeadForDetails(lead);
  };

  const handleEditLead = (lead: Lead) => {
    setSelectedLeadForEdit(lead);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const stats = {
    total: myLeads.length,
    active: activeLeads.length,
    pending: pendingLeads.length,
    qualified: myLeads.filter(
      (l) => {
        const status = l.status || l.currentStatus || 'NEW';
        return status === "qualified" ||
          status === "IN_PIPELINE" ||
          status === "ATTENDED";
      }
    ).length,
    totalValue: myLeads.reduce((sum, lead) => sum + (lead.value || 0), 0),
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {currentUser?.name}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <RefreshButton />
          {selectedLeads.length > 0 && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setShowAssignModal(true)}
            >
              <Settings className="h-4 w-4 mr-2" />
              Assign Selected ({selectedLeads.length})
            </Button>
          )}
          
          {/* Content Dropdown Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="gradient-primary text-white shadow-glow" size="sm">
                <FileText className="h-4 w-4 mr-2" />
                Content
                <ChevronDown className="h-4 w-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem 
                onClick={() => setShowEmailLibrary(true)}
                className="cursor-pointer"
              >
                <FileText className="h-4 w-4 mr-2" />
                Email Library
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => setShowImagesDocuments(true)}
                className="cursor-pointer"
              >
                <Image className="h-4 w-4 mr-2" />
                Images & Documents
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          
          <Button
            onClick={onRequestLead}
            className="gradient-primary text-white shadow-glow"
          >
            <Send className="h-4 w-4 mr-2" />
            Request New Lead
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="crm-card">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <User className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">My Leads</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="crm-card">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-info/10 rounded-lg">
                <Phone className="h-5 w-5 text-info" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Leads</p>
                <p className="text-2xl font-bold">{stats.active}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="crm-card">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-success/10 rounded-lg">
                <CheckCircle className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Qualified</p>
                <p className="text-2xl font-bold">{stats.qualified}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* <Card className="crm-card">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Target className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Pipeline Value</p>
                <p className="text-2xl font-bold">${(stats.totalValue / 1000).toFixed(0)}K</p>
              </div>
            </div>
          </CardContent>
        </Card> */}
      </div>

      {/* Main Content */}
      <Tabs defaultValue="active" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="active">
            Active Leads ({activeLeads.length})
          </TabsTrigger>
          <TabsTrigger value="call-review" className="relative">
            <Phone className="h-4 w-4 mr-2" />
            Call Review
          </TabsTrigger>
          <TabsTrigger value="all">All My Leads</TabsTrigger>
          <TabsTrigger value="timeline">
            <User className="h-4 w-4 mr-2" />
            Timeline
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-6">
          <Card className="crm-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold">
                  Active Leads
                </CardTitle>
                {selectedLeads.length > 0 && (
                  <div className="flex items-center space-x-2">
                    <Button size="sm" onClick={() => setShowAssignModal(true)}>
                      <Settings className="h-4 w-4 mr-2" />
                      Assign ({selectedLeads.length})
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <LeadTable
                leads={activeLeads}
                onViewDetails={handleViewLead}
                onEdit={handleEditLead}
                userRole="employee"
                onSelectLead={setSelectedLeadForReview}
              showBulkActions={true}
              selectedLeads={selectedLeads}
              onSelectMultiple={setSelectedLeads}
              useServerSideFiltering={true}
              searchTerm={filters?.search || ""}
              statusFilter={filters?.status || "all"}
              ownerFilter="all"
              leadTypeFilter={filters?.leadType || "all"}
              sortBy={filters?.sortBy || "id"}
              sortOrder={filters?.sortOrder || "desc"}
              onSearchChange={onSearchChange}
              onStatusChange={onStatusChange}
              onOwnerChange={() => {}}
              onLeadTypeChange={onLeadTypeChange}
              onSortByChange={onSortByChange}
              onSortOrderChange={onSortOrderChange}
              onClearFilters={onClearFilters}
              />
            {/* Pagination Controls */}
            {pagination && (
              <PaginationControls
                currentPage={pagination.currentPage}
                totalPages={pagination.totalPages}
                totalCount={pagination.totalCount}
                limit={pagination.limit}
                hasNextPage={pagination.hasNextPage}
                hasPreviousPage={pagination.hasPreviousPage}
                onPageChange={onPageChange || (() => {})}
                onLimitChange={onLimitChange || (() => {})}
                limitOptions={[25, 50, 100, 200, 500, 1000]}
                showLimitSelector={true}
                showPageInfo={true}
              />
            )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="call-review" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Lead Selection Table */}
            <Card className="crm-card">
              <CardHeader>
                <CardTitle className="text-lg font-semibold flex items-center">
                  <Phone className="h-5 w-5 mr-2 text-primary" />
                  Select Lead for Call Review
                </CardTitle>
                <p className="text-muted-foreground text-sm">
                  Click on a lead to review your call with them
                </p>
              </CardHeader>
              <CardContent>
                <LeadTable
                  leads={activeLeads}
                  onViewDetails={handleViewLead}
                  onEdit={handleEditLead}
                  userRole="employee"
                  onSelectLead={setSelectedLeadForReview}
                  selectedLead={selectedLeadForReview}
                  useServerSideFiltering={true}
                  searchTerm={filters?.search || ""}
                  statusFilter={filters?.status || "all"}
                  ownerFilter="all"
                  leadTypeFilter={filters?.leadType || "all"}
                  sortBy={filters?.sortBy || "id"}
                  sortOrder={filters?.sortOrder || "desc"}
                  onSearchChange={onSearchChange}
                  onStatusChange={onStatusChange}
                  onOwnerChange={() => {}}
                  onLeadTypeChange={onLeadTypeChange}
                  onSortByChange={onSortByChange}
                  onSortOrderChange={onSortOrderChange}
                  onClearFilters={onClearFilters}
                />
                {/* Pagination Controls */}
                {pagination && (
                  <PaginationControls
                    currentPage={pagination.currentPage}
                    totalPages={pagination.totalPages}
                    totalCount={pagination.totalCount}
                    limit={pagination.limit}
                    hasNextPage={pagination.hasNextPage}
                    hasPreviousPage={pagination.hasPreviousPage}
                    onPageChange={onPageChange || (() => {})}
                    onLimitChange={onLimitChange || (() => {})}
                    limitOptions={[25, 50, 100, 200, 500, 1000]}
                    showLimitSelector={true}
                    showPageInfo={true}
                  />
                )}
              </CardContent>
            </Card>

            {/* Call Review Form */}
            <CallReviewForm
              selectedLead={selectedLeadForReview}
              onSubmitReview={onSubmitCallReview}
            />
          </div>
        </TabsContent>

        <TabsContent value="all">
          <Card className="crm-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold">
                  All My Leads {pagination ? `(${pagination.totalCount})` : `(${myLeads.length})`}
                  {isLoading && (
                    <div className="ml-2 h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  )}
                </CardTitle>
                {selectedLeads.length > 0 && (
                  <div className="flex items-center space-x-2">
                    <Button size="sm" onClick={() => setShowAssignModal(true)}>
                      <Settings className="h-4 w-4 mr-2" />
                      Assign ({selectedLeads.length})
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>

              <LeadTable
                leads={myLeads}
                onViewDetails={handleViewLead}
                onEdit={handleEditLead}
                userRole="employee"
                showBulkActions={true}
                selectedLeads={selectedLeads}
                onSelectMultiple={setSelectedLeads}
                useServerSideFiltering={true}
                searchTerm={filters?.search || ""}
                statusFilter={filters?.status || "all"}
                ownerFilter="all"
                leadTypeFilter={filters?.leadType || "all"}
                sortBy={filters?.sortBy || "id"}
                sortOrder={filters?.sortOrder || "desc"}
                onSearchChange={onSearchChange}
                onStatusChange={onStatusChange}
                onOwnerChange={() => {}}
                onLeadTypeChange={onLeadTypeChange}
                onSortByChange={onSortByChange}
                onSortOrderChange={onSortOrderChange}
                onClearFilters={onClearFilters}
              />
              
              {/* Pagination Controls */}
              {pagination && (
                <PaginationControls
                  currentPage={pagination.currentPage}
                  totalPages={pagination.totalPages}
                  totalCount={pagination.totalCount}
                  limit={pagination.limit}
                  hasNextPage={pagination.hasNextPage}
                  hasPreviousPage={pagination.hasPreviousPage}
                  onPageChange={onPageChange || (() => {})}
                  onLimitChange={onLimitChange || (() => {})}
                  limitOptions={[25, 50, 100, 200, 500, 1000]}
                  showLimitSelector={true}
                  showPageInfo={true}
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeline" className="space-y-6">
          <LeadTimeline
            leads={myLeads}
            refreshLeads={async () => {
              // This would be passed from parent component
              console.log("Refreshing my leads...");
            }}
            maxEvents={25}
          />
        </TabsContent>
      </Tabs>

      {/* Lead Details Modal */}
      <LeadDetailsModal
        lead={selectedLeadForDetails}
        isOpen={!!selectedLeadForDetails}
        onClose={() => setSelectedLeadForDetails(null)}
        onEdit={handleEditLead}
        userRole="employee"
      />

      {/* Edit Lead Modal */}
      <EditLeadModal
        lead={selectedLeadForEdit}
        isOpen={!!selectedLeadForEdit}
        onClose={() => setSelectedLeadForEdit(null)}
        onUpdateLead={handleUpdateLead}
        userRole="employee"
        isSubmitting={isSubmitting}
      />

      {/* Assign Leads Modal (Employee bulk-assign like Admin) */}
      <AssignLeadModal
        leads={
          selectedLeads
            .map((id) => leads.find((l) => l.id === id))
            .filter(Boolean) as Lead[]
        }
        teamMembers={teamMembers}
        isOpen={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        onAssignLeads={async (leadIds, assigneeId, notes) => {
          if (!onAssignLeads) return;
          setIsSubmitting(true);
          try {
            await onAssignLeads(leadIds, assigneeId, notes);
            setSelectedLeads([]);
            setShowAssignModal(false);
          } finally {
            setIsSubmitting(false);
          }
        }}
        userRole="team_lead"
        isSubmitting={isSubmitting}
      />

      {/* Content Modals */}
      <Dialog open={showEmailLibrary} onOpenChange={setShowEmailLibrary}>
        <DialogContent className="sm:max-w-7xl bg-card max-h-[90vh] overflow-hidden">
          <DialogHeader className="px-1">
            <DialogTitle className="text-2xl font-bold flex items-center">
              <FileText className="h-6 w-6 mr-2 text-blue-500" />
              Email Library
            </DialogTitle>
            <DialogDescription>
              Send emails to your leads with email addresses. Only leads with valid email addresses are shown.
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-auto px-1 max-h-[calc(95vh-120px)]">
            <EmailLibrary 
              leads={myLeads} 
              userRole="employee" 
              currentUser={currentUser}
            />
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showImagesDocuments} onOpenChange={setShowImagesDocuments}>
        <DialogContent className="sm:max-w-7xl bg-card max-h-[95vh] overflow-hidden">
          <DialogHeader className="px-1">
            <DialogTitle className="text-2xl font-bold flex items-center">
              <Image className="h-6 w-6 mr-2 text-green-500" />
              Images & Documents
            </DialogTitle>
            <DialogDescription>
              Manage company assets and documents for email attachments. Upload and organize files for use across all dashboards.
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-auto px-1 max-h-[calc(95vh-120px)]">
            <ImagesDocuments 
              userRole="employee" 
              currentUser={currentUser}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EmployeeDashboard;