import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import LeadTable from "./LeadTable";
import CallReviewForm from "./CallReviewForm";
import LeadDetailsModal from "./LeadDetailsModal";
import EditLeadModal from "./EditLeadModal";
import AssignLeadModal, { TeamMember } from "./AssignLeadModal";
import UnassignLeadModal from "./UnassignLeadModal";
import LeadTimeline from "./LeadTimeline";
import { Lead } from "./LeadCard";
import StatusBadge from "./StatusBadge";
import PaginationControls from "../common/PaginationControls";
import { Users, Target, Phone, UserCheck, Settings, Send, FileText, Image, ChevronDown, UserX } from "lucide-react";
import RefreshButton from "../common/RefreshButton";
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

interface TeamLeadDashboardProps {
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
    owner: string;
    search: string;
    status: string;
    leadType: string;
    sortBy: string;
    sortOrder: string;
  };
  currentUser: { id: string; username: string; email?: string };
  teamMembers: TeamMember[];
  isLoading?: boolean;
  onAssignLeads?: (leadIds: string[], assigneeId: string, notes?: string) => Promise<void>;
  onUnassignLeads?: (leadIds: string[], unassigneeId: string, notes?: string) => Promise<void>;
  onViewLead?: (lead: Lead) => void;
  onEditLead?: (lead: Lead) => void;
  onUpdateLead?: (leadId: string, updatedData: Partial<Lead>) => Promise<void>;
  onSubmitCallReview?: (leadId: string, reviewData: { rating: number; comments: string }) => void;
  onRequestLead?: () => void;
  onPageChange?: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  onSearchChange?: (search: string) => void;
  onStatusChange?: (status: string) => void;
  onOwnerChange?: (owner: string) => void;
  onLeadTypeChange?: (leadType: string) => void;
  onSortByChange?: (sortBy: string) => void;
  onSortOrderChange?: (sortOrder: string) => void;
  onClearFilters?: () => void;
}

const TeamLeadDashboard = ({ 
  leads, 
  pagination,
  filters,
  currentUser, 
  teamMembers,
  isLoading = false,
  onAssignLeads, 
  onUnassignLeads,
  onViewLead, 
  onEditLead,
  onUpdateLead,
  onSubmitCallReview,
  onRequestLead,
  onPageChange,
  onLimitChange,
  onSearchChange,
  onStatusChange,
  onOwnerChange,
  onLeadTypeChange,
  onSortByChange,
  onSortOrderChange,
  onClearFilters
}: TeamLeadDashboardProps) => {
  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  const [assigneeId, setAssigneeId] = useState<string>("");
  const [selectedLeadForReview, setSelectedLeadForReview] = useState<Lead | null>(null);
  
  // Modal states
  const [selectedLeadForDetails, setSelectedLeadForDetails] = useState<Lead | null>(null);
  const [selectedLeadForEdit, setSelectedLeadForEdit] = useState<Lead | null>(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showUnassignModal, setShowUnassignModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showEmailLibrary, setShowEmailLibrary] = useState(false);
  const [showImagesDocuments, setShowImagesDocuments] = useState(false);
  const [showSelectMultipleModal, setShowSelectMultipleModal] = useState(false);
  const [selectMultipleCount, setSelectMultipleCount] = useState<number>(100);
  const [selectSource, setSelectSource] = useState<"unassigned" | "team">("team");

  // Debug: Log all leads received
  console.log('TeamLeadDashboard - All leads received:', leads);
  console.log('TeamLeadDashboard - Current user:', currentUser);
  console.log('TeamLeadDashboard - Team members:', teamMembers);

  // Team Lead can see leads they have access to (filtered by backend based on accessibleBy relationship)
  // All leads passed to this component are already filtered by backend
  const teamLeads = leads;

  // Unassigned leads are those owned by the current team lead (for assignment to team members)
  const unassignedLeads = leads.filter(lead => {
    const ownerId = typeof lead.owner === 'object' ? lead.owner?.id : lead.owner;
    return ownerId === currentUser.id;
  });
  
  // My leads are those created by this team lead OR assigned to them
  const myLeads = leads.filter(lead => {
    const createdById = lead.createdBy?.id;
    return createdById === currentUser?.id;
  });

  const teamStats = {
    total: teamLeads.length,
    unassigned: unassignedLeads.length,
    myLeads: myLeads.length,
    totalValue: teamLeads.reduce((sum, lead) => sum + (lead.value || 0), 0)
  };

  // Debug: Log lead counts and filtering
  console.log('TeamLeadDashboard - Debug filtering:', {
    currentUserId: currentUser?.id,
    totalLeads: leads.length,
    teamLeads: teamLeads.length,
    unassignedLeads: unassignedLeads.length,
    myLeads: myLeads.length,
    teamStats
  });

  const handleBulkAssign = () => {
    if (selectedLeads.length > 0) {
      setShowAssignModal(true);
    }
  };

  const handleAssignLeads = async (leadIds: string[], assigneeId: string, notes?: string) => {
    setIsSubmitting(true);
    try {
      await onAssignLeads?.(leadIds, assigneeId, notes);
      setSelectedLeads([]);
      setAssigneeId("");
      setShowAssignModal(false);
    } catch (error) {
      console.error("Error assigning leads:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBulkUnassign = () => {
    if (selectedLeads.length > 0) {
      setShowUnassignModal(true);
    }
  };

  const handleUnassignLeads = async (leadIds: string[], unassigneeId: string, notes?: string) => {
    setIsSubmitting(true);
    try {
      await onUnassignLeads?.(leadIds, unassigneeId, notes);
      setSelectedLeads([]);
      setShowUnassignModal(false);
    } catch (error) {
      console.error("Error unassigning leads:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleViewLead = (lead: Lead) => {
    setSelectedLeadForDetails(lead);
    onViewLead?.(lead);
  };

  const handleEditLead = (lead: Lead) => {
    setSelectedLeadForEdit(lead);
    onEditLead?.(lead);
  };

  const handleUpdateLead = async (leadId: string, updatedData: Partial<Lead>) => {
    console.log('TeamLeadDashboard - handleUpdateLead called:', { leadId, updatedData });
    setIsSubmitting(true);
    try {
      await onUpdateLead?.(leadId, updatedData);
      console.log('TeamLeadDashboard - Lead updated successfully');
    } catch (error) {
      console.error("TeamLeadDashboard - Error updating lead:", error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const recentActivity = teamLeads
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  const openSelectMultiple = (source: "unassigned" | "team") => {
    setSelectSource(source);
    setSelectMultipleCount(100);
    setShowSelectMultipleModal(true);
  };

  const confirmSelectMultiple = () => {
    const pool = selectSource === "unassigned" ? unassignedLeads : teamLeads;
    const count = Math.max(1, Math.floor(selectMultipleCount || 0));
    const ids = pool.slice(0, count).map((l) => l.id);
    setSelectedLeads(ids);
    setShowSelectMultipleModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Team Dashboard</h1>
          <p className="text-muted-foreground">Manage your team and assign leads efficiently</p>
        </div>
        <div className="flex items-center space-x-3">
          <Badge variant="outline" className="px-3 py-1">
            <Users className="h-4 w-4 mr-2" />
            {teamMembers.length} Team Members
          </Badge>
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
              <Button className="gradient-primary text-white shadow-glow">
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
          
          <Button onClick={onRequestLead} className="gradient-primary text-white shadow-glow">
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
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Team Leads</p>
                <p className="text-2xl font-bold">{teamStats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="crm-card">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-warning/10 rounded-lg">
                <UserCheck className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Unassigned</p>
                <p className="text-2xl font-bold">{teamStats.unassigned}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="crm-card">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-success/10 rounded-lg">
                <UserCheck className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">My Leads</p>
                <p className="text-2xl font-bold">{teamStats.myLeads}</p>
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
                <p className="text-2xl font-bold">${(teamStats.totalValue / 1000).toFixed(0)}K</p>
              </div>
            </div>
          </CardContent>
        </Card> */}
      </div>

      {/* Main Content */}
      <Tabs defaultValue="team" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="team">Team Overview</TabsTrigger>
          <TabsTrigger value="unassigned" className="relative">
            Unassigned
            {unassignedLeads.length > 0 && (
              <Badge variant="secondary" className="ml-2 text-xs">
                {unassignedLeads.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="my-leads">My Leads</TabsTrigger>
          <TabsTrigger value="call-review">
            <Phone className="h-4 w-4 mr-2" />
            Call Review
          </TabsTrigger>
          <TabsTrigger value="timeline">
            <Users className="h-4 w-4 mr-2" />
            Timeline
          </TabsTrigger>
        </TabsList>

        <TabsContent value="team" className="space-y-6">
          <Card className="crm-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold">
                    Team Leads {pagination ? `(${pagination.totalCount})` : `(${teamLeads.length})`}
                    {isLoading && (
                      <div className="ml-2 h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                    )}
                  </CardTitle>
                  <p className="text-muted-foreground text-sm mt-1">
                    Manage and assign leads to team members
                    {pagination && (
                      <span> - Page {pagination.currentPage} of {pagination.totalPages}</span>
                    )}
                  </p>
                </div>
                {selectedLeads.length > 0 && (
                  <div className="flex items-center space-x-2">
                    <Button size="sm" onClick={handleBulkAssign} disabled={isSubmitting}>
                      <Settings className="h-4 w-4 mr-2" />
                      Assign ({selectedLeads.length})
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleBulkUnassign} disabled={isSubmitting}>
                      <UserX className="h-4 w-4 mr-2" />
                      Unassign ({selectedLeads.length})
                    </Button>
                  </div>
                )}
                {!selectedLeads.length && (
                  <Button size="sm" variant="outline" onClick={() => openSelectMultiple("team")}>
                    Select Multiple
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>

              <LeadTable 
                leads={teamLeads}
                onViewDetails={handleViewLead}
                onEdit={handleEditLead}
                showBulkActions={true}
                userRole="team_lead"
                selectedLeads={selectedLeads}
                onSelectMultiple={setSelectedLeads}
                teamMembers={teamMembers}
                useServerSideFiltering={true}
                searchTerm={filters?.search || ""}
                statusFilter={filters?.status || "all"}
                ownerFilter={filters?.owner || "all"}
                leadTypeFilter={filters?.leadType || "all"}
                sortBy={filters?.sortBy || "id"}
                sortOrder={filters?.sortOrder || "desc"}
                onSearchChange={onSearchChange}
                onStatusChange={onStatusChange}
                onOwnerChange={onOwnerChange}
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

        <TabsContent value="unassigned">
          <Card className="crm-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold flex items-center">
                    <UserCheck className="h-5 w-5 mr-2 text-warning" />
                    Unassigned Leads ({unassignedLeads.length})
                  </CardTitle>
                  <p className="text-muted-foreground text-sm mt-1">
                    Assign these leads to your team members
                  </p>
                </div>
                {selectedLeads.length > 0 && (
                  <div className="flex items-center space-x-2">
                    <Button size="sm" onClick={handleBulkAssign} disabled={isSubmitting}>
                      <Settings className="h-4 w-4 mr-2" />
                      Assign ({selectedLeads.length})
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleBulkUnassign} disabled={isSubmitting}>
                      <UserX className="h-4 w-4 mr-2" />
                      Unassign ({selectedLeads.length})
                    </Button>
                  </div>
                )}
                {!selectedLeads.length && unassignedLeads.length > 0 && (
                  <Button size="sm" variant="outline" onClick={() => openSelectMultiple("unassigned")}>
                    Select Multiple
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {unassignedLeads.length > 0 ? (
                <LeadTable 
                  leads={unassignedLeads}
                  onViewDetails={handleViewLead}
                  onEdit={handleEditLead}
                  showBulkActions={true}
                  userRole="team_lead"
                  selectedLeads={selectedLeads}
                  onSelectMultiple={setSelectedLeads}
                  teamMembers={teamMembers}
                />
              ) : (
                <div className="text-center py-12">
                  <UserCheck className="h-12 w-12 text-success mx-auto mb-4" />
                  <p className="text-muted-foreground">All leads are assigned</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="my-leads">
          <Card className="crm-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold">My Leads ({myLeads.length})</CardTitle>
                {selectedLeads.length > 0 && (
                  <div className="flex items-center space-x-2">
                    <Button size="sm" onClick={handleBulkAssign} disabled={isSubmitting}>
                      <Settings className="h-4 w-4 mr-2" />
                      Assign ({selectedLeads.length})
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleBulkUnassign} disabled={isSubmitting}>
                      <UserX className="h-4 w-4 mr-2" />
                      Unassign ({selectedLeads.length})
                    </Button>
                  </div>
                )}
                {!selectedLeads.length && (
                  <Button size="sm" variant="outline" onClick={() => openSelectMultiple("team")}>
                    Select Multiple
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <LeadTable 
                leads={myLeads}
                onViewDetails={handleViewLead}
                onEdit={handleEditLead}
                userRole="team_lead"
                showBulkActions={true}
                selectedLeads={selectedLeads}
                onSelectMultiple={setSelectedLeads}
                teamMembers={teamMembers}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="call-review" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Team Lead Selection Table */}
            <Card className="crm-card">
              <CardHeader>
                <CardTitle className="text-lg font-semibold flex items-center">
                  <Phone className="h-5 w-5 mr-2 text-primary" />
                  Team Call Reviews
                </CardTitle>
                <p className="text-muted-foreground text-sm">
                  Review calls made by your team members
                </p>
              </CardHeader>
              <CardContent>
                <LeadTable 
                  leads={teamLeads}
                  onViewDetails={handleViewLead}
                  onEdit={handleEditLead}
                  userRole="team_lead"
                  onSelectLead={setSelectedLeadForReview}
                  selectedLead={selectedLeadForReview}
                  teamMembers={teamMembers}
                />
              </CardContent>
            </Card>

            {/* Call Review Form */}
            <CallReviewForm 
              selectedLead={selectedLeadForReview} 
              onSubmitReview={onSubmitCallReview}
            />
          </div>
        </TabsContent>

        <TabsContent value="timeline" className="space-y-6">
          <LeadTimeline 
            leads={teamLeads}
            refreshLeads={async () => {
              // This would be passed from parent component
              console.log('Refreshing team leads...');
            }}
            maxEvents={30}
          />
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <LeadDetailsModal
        lead={selectedLeadForDetails}
        isOpen={!!selectedLeadForDetails}
        onClose={() => setSelectedLeadForDetails(null)}
        onEdit={handleEditLead}
        userRole="team_lead"
      />

      <EditLeadModal
        lead={selectedLeadForEdit}
        isOpen={!!selectedLeadForEdit}
        onClose={() => setSelectedLeadForEdit(null)}
        onUpdateLead={handleUpdateLead}
        userRole="team_lead"
        isSubmitting={isSubmitting}
      />

      <AssignLeadModal
        leads={selectedLeads.map(id => leads.find(lead => lead.id === id)).filter(Boolean) as Lead[]}
        teamMembers={teamMembers}
        isOpen={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        onAssignLeads={handleAssignLeads}
        userRole="team_lead"
        isSubmitting={isSubmitting}
      />

      <UnassignLeadModal
        leads={selectedLeads.map(id => leads.find(lead => lead.id === id)).filter(Boolean) as Lead[]}
        teamMembers={teamMembers}
        isOpen={showUnassignModal}
        onClose={() => setShowUnassignModal(false)}
        onUnassignLeads={handleUnassignLeads}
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
              Send emails to your leads with email addresses
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-auto px-1 max-h-[calc(95vh-120px)]">
            <EmailLibrary 
              leads={teamLeads} 
              userRole="team_lead" 
              currentUser={{ id: currentUser.id, name: currentUser.username, email: currentUser.email }}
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
              Manage company assets and documents for email attachments
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-auto px-1 max-h-[calc(95vh-120px)]">
            <ImagesDocuments 
              userRole="team_lead" 
              currentUser={{ id: currentUser.id, name: currentUser.username, email: currentUser.email }}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Select Multiple Modal */}
      <Dialog open={showSelectMultipleModal} onOpenChange={setShowSelectMultipleModal}>
        <DialogContent className="sm:max-w-md bg-card">
          <DialogHeader>
            <DialogTitle>Select Multiple Leads</DialogTitle>
            <DialogDescription>
              Choose how many leads to select from {selectSource === "unassigned" ? "Unassigned" : "Team"}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="tl-select-multiple-count">Number of leads</Label>
              <Input
                id="tl-select-multiple-count"
                type="number"
                min={1}
                value={selectMultipleCount}
                onChange={(e) => setSelectMultipleCount(parseInt(e.target.value || "0", 10))}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setShowSelectMultipleModal(false)} disabled={isSubmitting}>Cancel</Button>
            <Button onClick={confirmSelectMultiple} disabled={(selectSource === "unassigned" ? unassignedLeads.length : teamLeads.length) === 0 || isSubmitting}>
              Select
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TeamLeadDashboard;