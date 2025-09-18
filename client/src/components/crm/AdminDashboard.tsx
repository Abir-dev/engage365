import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import AnalyticsCards from "./AnalyticsCards";
import LeadsChart from "./LeadsChart";
import LeadTable from "./LeadTable";
import CreateLeadModal from "./CreateLeadModal";
import AdminCreateLeadModal, { PrismaLead } from "./AdminCreateLeadModal";
import CreateEmployeeModal from "./CreateEmployeeModal";
import LeadDetailsModal from "./LeadDetailsModal";
import EditLeadModal from "./EditLeadModal";
import AssignLeadModal, { TeamMember } from "./AssignLeadModal";
import UnassignLeadModal from "./UnassignLeadModal";
import BulkStatusEditModal from "./BulkStatusEditModal";
import StatusBadge, { LeadStatus, PrismaLeadStatus } from "./StatusBadge";
import LeadTimeline from "./LeadTimeline";
import { deleteLead, Lead } from "@/services/leadsService";
import {
  CheckCircle,
  XCircle,
  Clock,
  Users,
  AlertTriangle,
  Plus,
  UserPlus,
  Settings,
  Eye,
  Edit,
  ChevronDown,
  UserCheck,
  Trash2,
} from "lucide-react";
import RefreshButton from "@/components/common/RefreshButton";
import ExtractFromSheetModal from "./ExtractFromSheetModal";
import EmailLibrary from "./EmailLibrary";
import ImagesDocuments from "./ImagesDocuments";
import { FileSpreadsheet, FileText, Image, UserX } from "lucide-react";

// Define AnalyticsData type
interface AnalyticsData {
  totalLeads: number;
  newLeads: number;
  qualifiedLeads: number;
  lostLeads: number;
  contactedLeads: number;
  pendingLeads: number;
  totalValue: number;
  conversionRate: number;
}

interface AdminDashboardProps {
  leads: Lead[];
  analytics: AnalyticsData;
  teamMembers: TeamMember[];
  currentUserId?: string;
  focusSection?: string;
  onApproveLead?: (leadId: string) => void;
  onRejectLead?: (leadId: string) => void;
  onViewLead?: (lead: Lead) => void;
  onEditLead?: (lead: Lead) => void;
  onUpdateLead?: (leadId: string, updatedData: Partial<Lead>) => Promise<void>;
  onCreateLead?: (leadData: PrismaLead) => Promise<void>;
  onCreateEmployee?: (employeeData: unknown) => void;
  onAssignLeads?: (
    leadIds: string[],
    assigneeId: string,
    notes?: string
  ) => Promise<void>;
  onUnassignLeads?: (
    leadIds: string[],
    unassigneeId: string,
    notes?: string
  ) => Promise<void>;
  onDeleteLead?: (leadId: string) => void;
  onRefreshLeads?: () => Promise<void>;
}

/**
 * AdminDashboard Component with Pagination Support
 * 
 * PAGINATION IMPLEMENTATION NOTES:
 * ================================
 * 
 * Current Implementation (Phase 1):
 * - Limited to first 1000 leads for performance
 * - Server API supports pagination parameters (page, limit)
 * - Client service function accepts pagination parameters
 * - Basic pagination state management in place
 * - UI shows pagination info and loading states
 * 
 * TODO: Future Pagination Enhancements (Phase 2):
 * ===============================================
 * 1. Server-side improvements:
 *    - Add total count query for pagination metadata
 *    - Return pagination info (totalPages, hasNext, hasPrevious)
 *    - Add search/filter parameters
 *    - Add sorting options
 *    - Consider cursor-based pagination for large datasets
 * 
 * 2. Client-side improvements:
 *    - Implement proper pagination controls (Previous/Next buttons)
 *    - Add page number indicators
 *    - Add page size selector
 *    - Add jump to page functionality
 *    - Implement infinite scroll or virtual scrolling
 *    - Add search and filter functionality
 *    - Add sorting controls
 * 
 * 3. Performance optimizations:
 *    - Implement virtual scrolling for large datasets
 *    - Add caching for previously loaded pages
 *    - Add optimistic updates for better UX
 *    - Consider implementing server-side filtering/sorting
 * 
 * 4. UX improvements:
 *    - Add loading skeletons
 *    - Add error states and retry functionality
 *    - Add keyboard navigation
 *    - Add URL-based pagination state
 */
const AdminDashboard = ({
  leads,
  analytics,
  teamMembers,
  currentUserId,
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
  focusSection,
}: AdminDashboardProps) => {
  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  const [assigneeId, setAssigneeId] = useState<string>("");

  // Modal states
  const [selectedLeadForDetails, setSelectedLeadForDetails] =
    useState<Lead | null>(null);
  const [selectedLeadForEdit, setSelectedLeadForEdit] = useState<Lead | null>(
    null
  );
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showUnassignModal, setShowUnassignModal] = useState(false);
  const [showBulkStatusEditModal, setShowBulkStatusEditModal] = useState(false);
  const [showCreateLeadModal, setShowCreateLeadModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showExtractModal, setShowExtractModal] = useState(false);
  const [showEmailLibrary, setShowEmailLibrary] = useState(false);
  const [showImagesDocuments, setShowImagesDocuments] = useState(false);
  const [showSelectMultipleModal, setShowSelectMultipleModal] = useState(false);
  const [selectMultipleCount, setSelectMultipleCount] = useState<number>(100);
  const [selectSource, setSelectSource] = useState<"unassigned" | "all">("all");
  const [openEmployeeModal, setOpenEmployeeModal] = useState(false);
  const [tabValue, setTabValue] = useState("overview");
  
  // TODO: Pagination state management
  // For now, we're limiting to first 1000 leads as requested
  // Later, we can implement proper pagination with:
  // - currentPage, totalPages, pageSize
  // - loading states for page transitions
  // - search/filter functionality
  // - infinite scroll or virtual scrolling for better performance
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(1000); // Fixed at 1000 for now as requested
  const [isLoadingLeads, setIsLoadingLeads] = useState(false);
  const [totalLeadsCount, setTotalLeadsCount] = useState(0); // TODO: Get from API response

  // Admin can see all leads - no additional filtering needed
  const pendingLeads = leads.filter((lead) => lead.isApproved === false);
  
  // Unassigned leads are those owned by the current admin user
  const unassignedLeads = leads.filter((lead) => {
    const ownerId = typeof lead.owner === 'object' ? lead.owner?.id : lead.owner;
    return ownerId === currentUserId;
  });
  
  // Debug logging for admin filtering
  console.log('AdminDashboard - Debug filtering:', {
    totalLeads: leads.length,
    pendingLeads: pendingLeads.length,
    unassignedLeads: unassignedLeads.length,
    currentUserId
  });
  const recentActivity = leads
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    .slice(0, 5);


  const handleBulkApprove = () => {
    selectedLeads.forEach((leadId) => {
      onApproveLead?.(leadId);
    });
    setSelectedLeads([]);
  };

  const handleBulkAssign = () => {
    if (selectedLeads.length > 0) {
      setShowAssignModal(true);
    }
  };

  const handleAssignLeads = async (
    leadIds: string[],
    assigneeId: string,
    notes?: string
  ) => {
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

  const handleBulkStatusEdit = () => {
    if (selectedLeads.length > 0) {
      setShowBulkStatusEditModal(true);
    }
  };

  const handleUnassignLeads = async (
    leadIds: string[],
    unassigneeId: string,
    notes?: string
  ) => {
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

  const handleBulkStatusUpdate = async (
    leadIds: string[],
    newStatus: PrismaLeadStatus
  ) => {
    setIsSubmitting(true);
    try {
      // Update each lead's status
      const updatePromises = leadIds.map(leadId => 
        onUpdateLead?.(leadId, { currentStatus: newStatus })
      );
      
      await Promise.all(updatePromises);
      setSelectedLeads([]);
      setShowBulkStatusEditModal(false);
    } catch (error) {
      console.error("Error updating lead statuses:", error);
      throw error;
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

  const handleUpdateLead = async (
    leadId: string,
    updatedData: Partial<Lead>
  ) => {
    console.log('AdminDashboard - handleUpdateLead called:', { leadId, updatedData });
    setIsSubmitting(true);
    try {
      await onUpdateLead?.(leadId, updatedData);
      console.log('AdminDashboard - Lead updated successfully');
    } catch (error) {
      console.error("AdminDashboard - Error updating lead:", error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateLead = async (leadData: PrismaLead) => {
    setIsSubmitting(true);
    try {
      // Convert PrismaLead to include a combined name field for compatibility
      const leadWithName = {
        ...leadData,
        name: `${leadData.firstName} ${leadData.lastName}`.trim(),
      };

      await onCreateLead?.(leadWithName);
      setShowCreateLeadModal(false);
    } catch (error) {
      console.error("Error creating lead:", error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteLead = (lead: Lead) => {
    setLeadToDelete(lead);
    setShowDeleteDialog(true);
  };

  const confirmDeleteLead = async () => {
    if (!currentUserId || !leadToDelete) {
      console.error("Current user ID or lead to delete is missing");
      return;
    }

    setIsSubmitting(true);
    try {
      await deleteLead(leadToDelete.id, currentUserId);
      // Call the parent's delete handler to update the UI
      onDeleteLead?.(leadToDelete.id);
      console.log("Lead deleted successfully");
      setShowDeleteDialog(false);
      setLeadToDelete(null);
    } catch (error) {
      console.error("Error deleting lead:", error);
      alert("Failed to delete lead. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const cancelDeleteLead = () => {
    setShowDeleteDialog(false);
    setLeadToDelete(null);
  };

  const handleBulkDelete = () => {
    if (selectedLeads.length > 0) {
      setShowBulkDeleteDialog(true);
    }
  };

  const confirmBulkDelete = async () => {
    if (!currentUserId || selectedLeads.length === 0) {
      console.error("Current user ID or selected leads are missing");
      return;
    }

    setIsSubmitting(true);
    try {
      // Delete all selected leads
      const deletePromises = selectedLeads.map(leadId => 
        deleteLead(leadId, currentUserId)
      );
      
      await Promise.all(deletePromises);
      
      // Call the parent's delete handler for each lead to update the UI
      selectedLeads.forEach(leadId => {
        onDeleteLead?.(leadId);
      });
      
      console.log(`Successfully deleted ${selectedLeads.length} leads`);
      setShowBulkDeleteDialog(false);
      setSelectedLeads([]);
    } catch (error) {
      console.error("Error deleting leads:", error);
      alert("Failed to delete some leads. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const cancelBulkDelete = () => {
    setShowBulkDeleteDialog(false);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const openSelectMultiple = (source: "unassigned" | "all") => {
    setSelectSource(source);
    setSelectMultipleCount(100);
    setShowSelectMultipleModal(true);
  };

  const confirmSelectMultiple = () => {
    const pool = selectSource === "unassigned" ? unassignedLeads : leads;
    const count = Math.max(1, Math.floor(selectMultipleCount || 0));
    const ids = pool.slice(0, count).map((l) => l.id);
    setSelectedLeads(ids);
    setShowSelectMultipleModal(false);
  };

  // TODO: Function to handle pagination changes
  // This will be used when implementing proper pagination later
  const handlePageChange = async (newPage: number) => {
    setIsLoadingLeads(true);
    try {
      // TODO: Call onRefreshLeads with new page parameters
      // For now, we'll just update the current page state
      setCurrentPage(newPage);
      // Later: await onRefreshLeads?.(newPage, pageSize);
    } catch (error) {
      console.error('Error changing page:', error);
      toast({
        title: "Error",
        description: "Failed to load page. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingLeads(false);
    }
  };

  // Listen to global open-create-employee event
  useEffect(() => {
    function onOpenEmployee() {
      setOpenEmployeeModal(true);
    }
    window.addEventListener("open-create-employee", onOpenEmployee);
    return () => window.removeEventListener("open-create-employee", onOpenEmployee);
  }, []);

  // Listen to chatbot lead actions
  useEffect(() => {
    function onLeadAction(e: Event) {
      const detail = (e as CustomEvent).detail as { type: string; query?: string } | undefined;
      if (!detail?.query) return;
      
      // Extract lead name/identifier from query
      const query = detail.query.toLowerCase();
      const leadName = query.replace(/^(open lead details of|view lead details of|show lead details of|edit lead|modify lead|update lead)\s*/i, "").trim();
      
      // Find matching lead
      const matchingLead = leads.find(lead => 
        lead.customerName?.toLowerCase().includes(leadName) || 
        lead.name?.toLowerCase().includes(leadName) ||
        lead.emailId?.toLowerCase().includes(leadName)
      );
      
      if (matchingLead) {
        console.log("Found matching lead:", matchingLead);
        if (detail.type === "view_lead") {
          console.log("Setting selectedLeadForDetails:", matchingLead);
          setSelectedLeadForDetails(matchingLead);
          toast({
            title: "Lead Found",
            description: `Opening details for ${matchingLead.customerName || matchingLead.name}`,
          });
        } else if (detail.type === "edit_lead") {
          console.log("Setting selectedLeadForEdit:", matchingLead);
          setSelectedLeadForEdit(matchingLead);
          toast({
            title: "Lead Found",
            description: `Opening edit form for ${matchingLead.customerName || matchingLead.name}`,
          });
        }
      } else {
        toast({
          title: "Lead Not Found",
          description: `Could not find a lead matching "${leadName}". Please check the name and try again.`,
          variant: "destructive",
        });
      }
    }
    window.addEventListener("chatbot-lead-action", onLeadAction as any);
    return () => window.removeEventListener("chatbot-lead-action", onLeadAction as any);
  }, [leads]);

  // Respond to focusSection to switch tabs within dashboard
  useEffect(() => {
    if (!focusSection) return;
    const lower = focusSection.toLowerCase();
    if (lower.includes("lead")) setTabValue("all-leads");
    else if (lower.includes("pending")) setTabValue("pending");
    else if (lower.includes("unassigned")) setTabValue("unassigned");
    else setTabValue("overview");
  }, [focusSection]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Admin Dashboard
          </h1>
          <p className="text-muted-foreground">
            Manage leads, approve requests, and monitor performance
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Badge variant="outline" className="px-3 py-1">
            <Clock className="h-4 w-4 mr-2" />
            {pendingLeads.length} Pending Approval
          </Badge>
          <RefreshButton />
          
          {/* Leads Dropdown Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="gradient-primary text-white">
                <Plus className="h-4 w-4 mr-2" />
                Leads
                <ChevronDown className="h-4 w-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem 
                onClick={() => setShowCreateLeadModal(true)}
                className="cursor-pointer"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create New Lead
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => setShowExtractModal(true)}
                className="cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                Extract from Sheet
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          
          {/* Content Dropdown Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="gradient-primary text-white">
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
          
          <CreateEmployeeModal onCreateEmployee={onCreateEmployee} trigger={
            <Button className="gradient-primary text-white">
              <UserPlus className="h-4 w-4 mr-2" />
              Create Employee
            </Button>
          } />
        </div>
      </div>

      {/* Analytics Cards */}
      <AnalyticsCards
        data={
          analytics || {
            totalLeads: 0,
            newLeads: 0,
            qualifiedLeads: 0,
            lostLeads: 0,
            contactedLeads: 0,
            pendingLeads: 0,
            totalValue: 0,
            conversionRate: 0,
          }
        }
      />

      {/* Main Content Tabs */}
      <Tabs value={tabValue} onValueChange={setTabValue} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="pending" className="relative">
            Pending Approval
            {pendingLeads.length > 0 && (
              <Badge variant="destructive" className="ml-2 text-xs">
                {pendingLeads.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="unassigned" className="relative">
            Unassigned
            {unassignedLeads.length > 0 && (
              <Badge variant="secondary" className="ml-2 text-xs">
                {unassignedLeads.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="all-leads">All Leads</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <LeadsChart
              key={`leads-chart-${leads.length}`}
              leads={leads}
            />
            <LeadTimeline
              leads={leads}
              refreshLeads={async () => {
                // This would be passed from parent component
                console.log("Refreshing leads...");
              }}
              maxEvents={20}
            />
          </div>
        </TabsContent>

        <TabsContent value="pending">
          <Card className="crm-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold flex items-center">
                    <Clock className="h-5 w-5 mr-2 text-warning" />
                    Pending Approval ({pendingLeads.length})
                  </CardTitle>
                  <p className="text-muted-foreground text-sm mt-1">
                    Leads created by employees awaiting your approval
                  </p>
                </div>
                {selectedLeads.length > 0 && (
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleBulkApprove}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Approve Selected
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {pendingLeads.length > 0 ? (
                <div className="space-y-4">
                  {pendingLeads.map((lead) => (
                    <div
                      key={lead.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex items-center space-x-4">
                        <input
                          type="checkbox"
                          checked={selectedLeads.includes(lead.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedLeads([...selectedLeads, lead.id]);
                            } else {
                              setSelectedLeads(
                                selectedLeads.filter((id) => id !== lead.id)
                              );
                            }
                          }}
                          className="rounded"
                        />
                        <div>
                          <div className="font-medium">
                            {lead.customerName || lead.name}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {lead.emailId || "—"} • {lead.leadType || "—"}
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            Created {formatDate(lead.createdAt)}
                            {lead.followUpDate
                              ? ` • Follow-up: ${formatDate(lead.followUpDate)}`
                              : ""}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onRejectLead?.(lead.id)}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Reject
                        </Button>
                        <Button
                          size="sm"
                          className="bg-success text-success-foreground hover:bg-success/90"
                          onClick={() => onApproveLead?.(lead.id)}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Approve
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <CheckCircle className="h-12 w-12 text-success mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    No leads pending approval
                  </p>
                </div>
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
                    Leads owned by you that need to be assigned to team members
                  </p>
                </div>
                {!selectedLeads.length && (
                  <div className="flex items-center space-x-4">

                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        className="gradient-primary text-white"
                        size="sm"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        New Lead
                        <ChevronDown className="h-4 w-4 ml-2" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuItem 
                        onClick={() => setShowCreateLeadModal(true)}
                        className="cursor-pointer"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Create New Lead
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => setShowExtractModal(true)}
                        className="cursor-pointer"
                      >
                        <FileSpreadsheet className="h-4 w-4 mr-2" />
                        Extract from Sheet
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openSelectMultiple("unassigned")}
                >
                  Select Multiple
                </Button>
                </div>
                )}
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
                    <Button size="sm" variant="outline" onClick={handleBulkStatusEdit} disabled={isSubmitting}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Status ({selectedLeads.length})
                    </Button>
                    <Button 
                      size="sm" 
                      variant="destructive"
                      onClick={handleBulkDelete}
                      disabled={isSubmitting}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete All ({selectedLeads.length})
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <LeadTable
                leads={unassignedLeads}
                onViewDetails={handleViewLead}
                onEdit={handleEditLead}
                onDelete={handleDeleteLead}
                showBulkActions={true}
                userRole="admin"
                selectedLeads={selectedLeads}
                onSelectMultiple={setSelectedLeads}
                teamMembers={teamMembers}
              />
              
              {/* TODO: Pagination info for unassigned leads */}
              <div className="mt-4 pt-4 border-t border-border">
                <div className="text-sm text-muted-foreground">
                  Showing {unassignedLeads.length} unassigned leads (from first 1000 total leads)
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="all-leads">
          <Card className="crm-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold flex items-center">
                    <Users className="h-5 w-5 mr-2 text-primary" />
                    All Leads ({leads.length})
                    {/* TODO: Show loading indicator when fetching new pages */}
                    {isLoadingLeads && (
                      <div className="ml-2 h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                    )}
                  </CardTitle>
                  <p className="text-muted-foreground text-sm mt-1">
                    Manage and assign leads to team members (showing first 1000 leads)
                  </p>
                </div>
                {!selectedLeads.length && (
                  <div className="flex items-center space-x-4">

                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        className="gradient-primary text-white"
                        size="sm"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        New Lead
                        <ChevronDown className="h-4 w-4 ml-2" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuItem 
                        onClick={() => setShowCreateLeadModal(true)}
                        className="cursor-pointer"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Create New Lead
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => setShowExtractModal(true)}
                        className="cursor-pointer"
                      >
                        <FileSpreadsheet className="h-4 w-4 mr-2" />
                        Extract from Sheet
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openSelectMultiple("all")}
                >
                  Select Multiple
                </Button>
                </div>
                )}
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
                    <Button size="sm" variant="outline" onClick={handleBulkStatusEdit} disabled={isSubmitting}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Status ({selectedLeads.length})
                    </Button>
                    <Button 
                      size="sm" 
                      variant="destructive"
                      onClick={handleBulkDelete}
                      disabled={isSubmitting}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete All ({selectedLeads.length})
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <LeadTable
                leads={leads}
                onViewDetails={handleViewLead}
                onEdit={handleEditLead}
                onDelete={handleDeleteLead}
                showBulkActions={true}
                userRole="admin"
                selectedLeads={selectedLeads}
                onSelectMultiple={setSelectedLeads}
                teamMembers={teamMembers}
              />
              
              {/* TODO: Pagination Controls */}
              {/* For now, we're showing a simple info message about the 1000 lead limit */}
              {/* Later, we can implement proper pagination controls with: */}
              {/* - Previous/Next buttons */}
              {/* - Page number indicators */}
              {/* - Page size selector */}
              {/* - Jump to page functionality */}
              <div className="mt-4 pt-4 border-t border-border">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <div>
                    Showing {leads.length} leads (limited to first 1000 for performance)
                  </div>
                  <div className="flex items-center space-x-2">
                    {/* TODO: Add proper pagination controls here */}
                    <span>Page 1 of 1</span>
                    {/* Example of what proper pagination would look like:
                    <Button 
                      variant="outline" 
                      size="sm" 
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(currentPage - 1)}
                    >
                      Previous
                    </Button>
                    <span>Page {currentPage} of {Math.ceil(totalLeadsCount / pageSize)}</span>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      disabled={currentPage >= Math.ceil(totalLeadsCount / pageSize)}
                      onClick={() => setCurrentPage(currentPage + 1)}
                    >
                      Next
                    </Button>
                    */}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <AdminCreateLeadModal
        isOpen={showCreateLeadModal}
        onClose={() => setShowCreateLeadModal(false)}
        onCreateLead={handleCreateLead}
        teamMembers={teamMembers}
        isSubmitting={isSubmitting}
      />

      <LeadDetailsModal
        lead={selectedLeadForDetails}
        isOpen={!!selectedLeadForDetails}
        onClose={() => setSelectedLeadForDetails(null)}
        onEdit={handleEditLead}
        userRole="admin"
      />

      <EditLeadModal
        lead={selectedLeadForEdit}
        isOpen={!!selectedLeadForEdit}
        onClose={() => setSelectedLeadForEdit(null)}
        onUpdateLead={handleUpdateLead}
        userRole="admin"
        isSubmitting={isSubmitting}
      />

      <AssignLeadModal
        leads={selectedLeads
          .map((id) => leads.find((lead) => lead.id === id))
          .filter((lead): lead is Lead => Boolean(lead))}
        teamMembers={teamMembers}
        isOpen={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        onAssignLeads={handleAssignLeads}
        userRole="admin"
        isSubmitting={isSubmitting}
      />

      <UnassignLeadModal
        leads={selectedLeads
          .map((id) => leads.find((lead) => lead.id === id))
          .filter((lead): lead is Lead => Boolean(lead))}
        teamMembers={teamMembers}
        isOpen={showUnassignModal}
        onClose={() => setShowUnassignModal(false)}
        onUnassignLeads={handleUnassignLeads}
        userRole="admin"
        isSubmitting={isSubmitting}
      />

      <BulkStatusEditModal
        leads={selectedLeads
          .map((id) => leads.find((lead) => lead.id === id))
          .filter((lead): lead is Lead => Boolean(lead))}
        isOpen={showBulkStatusEditModal}
        onClose={() => setShowBulkStatusEditModal(false)}
        onUpdateStatus={handleBulkStatusUpdate}
        userRole="admin"
        isSubmitting={isSubmitting}
      />

      <ExtractFromSheetModal
        isOpen={showExtractModal}
        onClose={() => setShowExtractModal(false)}
        onImported={async (newLeads) => {
          console.log("Imported leads:", newLeads.length);
          // Refresh the leads data from the server
          if (onRefreshLeads) {
            try {
              await onRefreshLeads();
              console.log("Leads refreshed successfully after import");
            } catch (error) {
              console.error("Failed to refresh leads after import:", error);
            }
          }
        }}
      />

      {/* Select Multiple Modal */}
      <Dialog open={showSelectMultipleModal} onOpenChange={setShowSelectMultipleModal}>
        <DialogContent className="sm:max-w-md bg-card">
          <DialogHeader>
            <DialogTitle>Select Multiple Leads</DialogTitle>
            <DialogDescription>
              Choose how many leads to select from {selectSource === "unassigned" ? "Unassigned" : "All Leads"}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="select-multiple-count">Number of leads</Label>
              <Input
                id="select-multiple-count"
                type="number"
                min={1}
                value={selectMultipleCount}
                onChange={(e) => setSelectMultipleCount(parseInt(e.target.value || "0", 10))}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setShowSelectMultipleModal(false)} disabled={isSubmitting}>Cancel</Button>
            <Button onClick={confirmSelectMultiple} disabled={(selectSource === "unassigned" ? unassignedLeads.length : leads.length) === 0 || isSubmitting}>
              Select
            </Button>
          </div>
        </DialogContent>
      </Dialog>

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
              leads={leads} 
              userRole="admin" 
              currentUser={currentUserId ? { id: currentUserId, name: "Admin" } : undefined}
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
              userRole="admin" 
              currentUser={currentUserId ? { id: currentUserId, name: "Admin" } : undefined}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Lead</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the lead{" "}
              <span className="font-semibold text-foreground">
                "{leadToDelete?.customerName || leadToDelete?.name}"
              </span>
              ? This action cannot be undone and will permanently remove the
              lead from the system.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={cancelDeleteLead}
              disabled={isSubmitting}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteLead}
              disabled={isSubmitting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isSubmitting ? "Deleting..." : "Delete Lead"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Delete Confirmation Dialog */}
      <AlertDialog open={showBulkDeleteDialog} onOpenChange={setShowBulkDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Multiple Leads</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-semibold text-foreground">
                {selectedLeads.length} selected lead{selectedLeads.length > 1 ? 's' : ''}
              </span>
              ? This action cannot be undone and will permanently remove all
              selected leads from the system.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={cancelBulkDelete}
              disabled={isSubmitting}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmBulkDelete}
              disabled={isSubmitting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isSubmitting ? "Deleting..." : `Delete ${selectedLeads.length} Lead${selectedLeads.length > 1 ? 's' : ''}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminDashboard;
