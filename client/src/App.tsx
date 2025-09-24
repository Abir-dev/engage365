import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { toast } from "@/hooks/use-toast";
import LoginForm from "@/components/auth/LoginForm";
import AdminDashboard from "@/components/crm/AdminDashboard";
import TeamLeadDashboard from "@/components/crm/TeamLeadDashboard";
import EmployeeDashboard from "@/components/crm/EmployeeDashboard";
import CreateLeadModal from "@/components/crm/CreateLeadModal";
// Remove this import as we're using Lead from leadsService
// import { Lead } from "@/components/crm/LeadCard";
import { mockLeads, mockUsers, mockAnalytics } from "@/data/mockData";
import { UserProvider, useUser } from "./contexts/UserContext";
import { ChatWidget } from "./components/chatbot";
import { useNavigate } from "react-router-dom";
import {
  fetchAnalytics,
  fetchTeamMembers,
  createLead,
  updateLead,
  approveLead,
  rejectLead,
  assignLeads,
  unassignLeads,
  Lead as ApiLead,
  AnalyticsData,
  TeamMember,
} from "@/services/leadsService";
import { useLeadsData } from "@/hooks/useLeadsData";

interface User {
  id: string;
  name: string;
  username?: string; // Add username for compatibility
  email: string;
  role: "admin" | "team_lead" | "employee";
  department: string;
  avatar?: string;
}

const AppContent = () => {
  const { user, isAuthenticated, isLoading, logout } = useUser();
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [hasShownLoginSuccess, setHasShownLoginSuccess] = useState(false);
  
  // Use the new leads data hook
  const {
    leads,
    pagination,
    filters,
    isLoading: isLoadingLeads,
    error: leadsError,
    refetch: refetchLeads
  } = useLeadsData({
    userId: user?.id || '',
    userRole: user?.role || '',
    isAuthenticated
  });
  
  // Listen to chatbot action events
  useEffect(() => {
    function onChatAction(e: Event) {
      const detail = (e as CustomEvent).detail as { type: string; query?: string } | undefined;
      if (!detail) return;
      if (detail.type === "open-create-lead-modal") {
        // For admin and non-admin, we use the same modal; internal UI adapts by role
        setShowCreateModal(true);
      } else if (detail.type === "open-create-employee-modal") {
        // Only admins should see the create employee modal UI; for others, open request flow via create lead
        if (user?.role === "ADMIN") {
          // Emit a DOM event that AdminDashboard listens for to open CreateEmployeeModal
          window.dispatchEvent(new CustomEvent("open-create-employee"));
        } else {
          setShowCreateModal(true);
        }
      } else if (detail.type === "view_lead" || detail.type === "edit_lead") {
        // Emit lead action event for dashboards to handle
        window.dispatchEvent(new CustomEvent("chatbot-lead-action", { 
          detail: { type: detail.type, query: detail.query } 
        }));
      }
    }
    window.addEventListener("chatbot-action", onChatAction as any);
    return () => {
      window.removeEventListener("chatbot-action", onChatAction as any);
    };
  }, [user]);

  // Show login success message when user first logs in
  useEffect(() => {
    if (isAuthenticated && user && !hasShownLoginSuccess && !isLoading) {
      try { localStorage.setItem('current_user_id', user.id); } catch {}
      toast({
        title: "Login Successful",
        description: `Welcome back, ${user.name}!`,
      });
      setHasShownLoginSuccess(true);
    }
  }, [isAuthenticated, user, hasShownLoginSuccess, isLoading]);

  // Reset login success flag when user logs out
  useEffect(() => {
    if (!isAuthenticated) {
      try { localStorage.removeItem('current_user_id'); } catch {}
      setHasShownLoginSuccess(false);
    }
  }, [isAuthenticated]);

  // Fetch analytics and team members when user is authenticated
  useEffect(() => {
    const fetchAdditionalData = async () => {
      if (!isAuthenticated || !user) return;

      try {
        // Fetch analytics for admin
        if (user.role === "ADMIN") {
          try {
            const analyticsData = await fetchAnalytics(user.id);
            setAnalytics(analyticsData);
          } catch (error) {
            console.warn(
              "Failed to fetch analytics, using calculated data:",
              error
            );
            // Calculate analytics from leads if API fails
            const calculatedAnalytics = {
              totalLeads: leads.length,
              newLeads: leads.filter(
                (l) => l.status === "new" || l.status === "NEW"
              ).length,
              qualifiedLeads: leads.filter(
                (l) =>
                  l.status === "qualified" ||
                  l.status === "IN_PIPELINE" ||
                  l.status === "ATTENDED"
              ).length,
              contactedLeads: leads.filter(
                (l) =>
                  l.status === "contacted" || l.status === "ALREADY_CONTACTED"
              ).length,
              lostLeads: leads.filter(
                (l) =>
                  l.status === "lost" ||
                  l.status === "NOT_ATTENDED" ||
                  l.status === "NOT_INTERESTED" ||
                  l.status === "DO_NOT_PICKUP"
              ).length,
              pendingLeads: leads.filter(
                (l) =>
                  l.status === "pending" ||
                  l.status === "CALL_AGAIN" ||
                  l.status === "LATER"
              ).length,
              totalValue: leads.reduce(
                (sum, lead) => sum + (lead.value || 0),
                0
              ),
              conversionRate:
                Math.round(
                  (leads.filter(
                    (l) =>
                      l.status === "qualified" ||
                      l.status === "IN_PIPELINE" ||
                      l.status === "ATTENDED"
                  ).length /
                    leads.length) *
                    100
                ) || 0,
            };
            setAnalytics(calculatedAnalytics);
          }
        }

        // Fetch team members for team lead and admin
        if (user.role === "ADMIN" || user.role === "TEAM-LEAD" || user.role === "EMPLOYEE") {
          try {
            const teamMembersData = await fetchTeamMembers();
            setTeamMembers(teamMembersData);
          } catch (error) {
            console.warn(
              "Failed to fetch team members, using mock data:",
              error
            );
            setTeamMembers(mockUsers.filter((u) => u.role === "employee"));
          }
        }
      } catch (error) {
        console.error("Error fetching additional data:", error);
      }
    };

    fetchAdditionalData();
  }, [isAuthenticated, user, leads]);

  // Respond to chatbot navigation events
  useEffect(() => {
    function onChatNavigate(e: Event) {
      const detail = (e as CustomEvent).detail as { route: string; label?: string } | undefined;
      if (!detail?.route) return;
      try {
        navigate(detail.route);
      } catch {}
      toast({ title: "Navigation", description: `Opening my ${detail.label || detail.route.replace('/', '')}` });
    }
    window.addEventListener("chatbot-navigate", onChatNavigate as any);
    return () => window.removeEventListener("chatbot-navigate", onChatNavigate as any);
  }, [navigate]);

  const handleLogout = () => {
    logout();
    toast({
      title: "Logged out",
      description: "You have been successfully logged out.",
    });
  };

  const handleCreateLead = async (newLead: Partial<ApiLead>) => {
    // Refresh leads data after creating a new lead
    await refetchLeads();
  };

  const handleApproveLead = async (leadId: string) => {
    try {
      console.log('Approving lead:', leadId, 'with user ID:', user?.id);
      await approveLead(leadId, user?.id || '');
      
      const lead = leads.find((l) => l.id === leadId);
      toast({
        title: "Lead Approved",
        description: `${lead?.customerName || lead?.name} has been approved and is now active`,
      });

      // Refresh data from server to ensure consistency
      await refetchLeads();
    } catch (error) {
      console.error("Error approving lead:", error);
      toast({
        title: "Error",
        description: "Failed to approve lead. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleRejectLead = async (leadId: string) => {
    try {
      await rejectLead(leadId);
      
      const lead = leads.find((l) => l.id === leadId);
      toast({
        title: "Lead Rejected",
        description: `${lead?.customerName || lead?.name} has been rejected and removed`,
        variant: "destructive",
      });

      // Refresh data from server to ensure consistency
      await refetchLeads();
    } catch (error) {
      console.error("Error rejecting lead:", error);
      toast({
        title: "Error",
        description: "Failed to reject lead. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCreateEmployee = (employeeData: any) => {
    console.log("Creating employee:", employeeData);
    // In a real app, this would be handled by the backend
  };

  const handleCallReview = (leadId: string, reviewData: any) => {
    console.log("Call review submitted:", leadId, reviewData);
    // In a real app, this would be handled by the backend
  };

  const handleAssignLeads = async (
    leadIds: string[],
    assigneeId: string,
    notes?: string
  ) => {
    try {
      await assignLeads(leadIds, assigneeId, notes);

      const assignee =
        teamMembers.find((u) => u.id === assigneeId) ||
        mockUsers.find((u) => u.id === assigneeId);

      // Refresh leads data after assignment
      await refetchLeads();

      toast({
        title: "Leads Assigned",
        description: `${leadIds.length} lead(s) assigned to ${assignee?.name}`,
      });
    } catch (error) {
      console.error("Error assigning leads:", error);
      toast({
        title: "Error",
        description: "Failed to assign leads. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleUnassignLeads = async (
    leadIds: string[],
    unassigneeId: string,
    notes?: string
  ) => {
    try {
      await unassignLeads(leadIds, unassigneeId, notes);

      const unassignee =
        teamMembers.find((u) => u.id === unassigneeId) ||
        mockUsers.find((u) => u.id === unassigneeId);

      // Refresh leads data after unassignment
      await refetchLeads();

      toast({
        title: "Leads Unassigned",
        description: `${leadIds.length} lead(s) unassigned from ${unassignee?.name}`,
      });
    } catch (error) {
      console.error("Error unassigning leads:", error);
      toast({
        title: "Error",
        description: "Failed to unassign leads. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleViewLead = (lead: ApiLead) => {
    toast({
      title: "Opening Lead Details",
      description: `Viewing details for ${lead.name}`,
    });
  };

  const handleEditLead = (lead: ApiLead) => {
    toast({
      title: "Edit Lead",
      description: `Editing ${lead.name}`,
    });
  };

  const handleUpdateLead = async (
    leadId: string,
    updatedData: Partial<ApiLead>
  ) => {
    console.log('App - Updating lead:', { leadId, updatedData });
    
    try {
      // Call the service function to update the lead on the server
      const updatedLead = await updateLead(leadId, updatedData, user?.id);
      console.log('App - Lead updated on server:', updatedLead);
      
      // Refresh leads data after update
      await refetchLeads();
      
      console.log('App - Lead state updated successfully');
    } catch (error) {
      console.error('App - Error updating lead:', error);
      throw error; // Re-throw to let the calling component handle the error
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    // Refresh leads data after deletion
    await refetchLeads();

    // Show success message
    toast({
      title: "Lead Deleted",
      description: "The lead has been successfully deleted.",
    });
  };

  const handleRefreshLeads = async () => {
    if (!user) return;
    
    try {
      await refetchLeads();
      console.log("Leads refreshed successfully");
    } catch (error) {
      console.error("Error refreshing leads:", error);
      toast({
        title: "Error",
        description: "Failed to refresh leads data.",
        variant: "destructive",
      });
    }
  };

  // Pagination handlers - now use refetch with current filters
  const handlePageChange = (page: number) => {
    refetchLeads({
      page,
      limit: pagination?.limit || 100,
      search: filters?.search || '',
      status: filters?.status || 'all',
      leadType: filters?.leadType || 'all',
      owner: filters?.owner || 'all',
      sortBy: filters?.sortBy || 'id',
      sortOrder: filters?.sortOrder || 'desc'
    });
  };

  const handleLimitChange = (limit: number) => {
    refetchLeads({
      page: 1, // Reset to first page when changing limit
      limit,
      search: filters?.search || '',
      status: filters?.status || 'all',
      leadType: filters?.leadType || 'all',
      owner: filters?.owner || 'all',
      sortBy: filters?.sortBy || 'id',
      sortOrder: filters?.sortOrder || 'desc'
    });
  };

  const handleSearchChange = (search: string) => {
    refetchLeads({
      page: 1, // Reset to first page when searching
      limit: pagination?.limit || 100,
      search,
      status: filters?.status || 'all',
      leadType: filters?.leadType || 'all',
      sortBy: filters?.sortBy || 'id',
      sortOrder: filters?.sortOrder || 'desc'
    });
  };

  const handleStatusChange = (status: string) => {
    refetchLeads({
      page: 1, // Reset to first page when filtering
      limit: pagination?.limit || 100,
      search: filters?.search || '',
      status,
      leadType: filters?.leadType || 'all',
      sortBy: filters?.sortBy || 'id',
      sortOrder: filters?.sortOrder || 'desc'
    });
  };

  const handleLeadTypeChange = (leadType: string) => {
    refetchLeads({
      page: 1, // Reset to first page when filtering
      limit: pagination?.limit || 100,
      search: filters?.search || '',
      status: filters?.status || 'all',
      leadType,
      owner: filters?.owner || 'all',
      sortBy: filters?.sortBy || 'id',
      sortOrder: filters?.sortOrder || 'desc'
    });
  };

  const handleOwnerChange = (owner: string) => {
    refetchLeads({
      page: 1, // Reset to first page when filtering
      limit: pagination?.limit || 100,
      search: filters?.search || '',
      status: filters?.status || 'all',
      leadType: filters?.leadType || 'all',
      owner,
      sortBy: filters?.sortBy || 'id',
      sortOrder: filters?.sortOrder || 'desc'
    });
  };

  const handleSortByChange = (sortBy: string) => {
    refetchLeads({
      page: 1, // Reset to first page when sorting
      limit: pagination?.limit || 100,
      search: filters?.search || '',
      status: filters?.status || 'all',
      leadType: filters?.leadType || 'all',
      sortBy,
      sortOrder: filters?.sortOrder || 'desc'
    });
  };

  const handleSortOrderChange = (sortOrder: string) => {
    refetchLeads({
      page: 1, // Reset to first page when sorting
      limit: pagination?.limit || 100,
      search: filters?.search || '',
      status: filters?.status || 'all',
      leadType: filters?.leadType || 'all',
      sortBy: filters?.sortBy || 'id',
      sortOrder
    });
  };

  const handleClearFilters = () => {
    refetchLeads({
      page: 1,
      limit: pagination?.limit || 100,
      search: '',
      status: 'all',
      leadType: 'all',
      owner: 'all',
      sortBy: 'id',
      sortOrder: 'desc'
    });
  };

  // Use fetched analytics or calculate from leads
  const calculatedAnalytics = {
    totalLeads: leads.length,
    newLeads: leads.filter((l) => l.status === "new" || l.status === "NEW")
      .length,
    qualifiedLeads: leads.filter(
      (l) =>
        l.status === "qualified" ||
        l.status === "IN_PIPELINE" ||
        l.status === "ATTENDED"
    ).length,
    contactedLeads: leads.filter(
      (l) => l.status === "contacted" || l.status === "ALREADY_CONTACTED"
    ).length,
    lostLeads: leads.filter(
      (l) =>
        l.status === "lost" ||
        l.status === "NOT_ATTENDED" ||
        l.status === "DO_NOT_PICKUP"
    ).length,
    pendingLeads: leads.filter(
      (l) =>
        l.status === "pending" ||
        l.status === "CALL_AGAIN" ||
        l.status === "LATER"
    ).length,
    totalValue: leads.reduce((sum, lead) => sum + (lead.value || 0), 0),
    conversionRate:
      Math.round(
        (leads.filter(
          (l) =>
            l.status === "qualified" ||
            l.status === "IN_PIPELINE" ||
            l.status === "ATTENDED"
        ).length /
          leads.length) *
          100
      ) || 0,
  };

  const finalAnalytics = analytics || calculatedAnalytics;

  if (isLoading ) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">
            {isLoading ? "Authenticating..." : "Loading data..."}
          </p>
        </div>
      </div>
    );
  }

  console.log(user, isAuthenticated);

  if (!isAuthenticated || !user) {
    return <LoginForm />;
  }

  // Convert user role from context to match the expected format
  // Note: UserContext normalizes roles by converting underscores to hyphens
  const roleMapping: Record<string, "admin" | "team_lead" | "employee"> = {
    ADMIN: "admin",
    "TEAM-LEAD": "team_lead",
    "sub-admin": "admin", // Treat sub_admin as admin for now
    employee: "employee",
  };

  const userRole = roleMapping[user?.role] || "employee";

  // Debug logging to see what roles are being received
  console.log("User role from context:", user.role);
  console.log("Converted userRole:", userRole);

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="gradient-hero w-11 h-11 rounded-xl flex items-center justify-center mx-auto shadow-glow">
                <img src="/logo4.png" alt="Logo" className="w-18 h-18" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-foreground">
                  Engage
                  <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
                    365
                  </span>
                </h1>

                <p className="text-xs text-muted-foreground">
                  Premium CRM Platform
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-foreground">
                  {user.name}
                </p>
                <p className="text-xs text-muted-foreground capitalize">
                  {userRole.replace("_", " ")}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="text-sm bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent"
              >
                <img
                  src="/logout.png"
                  alt="Logout"
                  className="w-7 h-7 cursor-pointer hover:text-red-500 transition-colors duration-200 ease-in-out rounded-full"
                />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="container mx-auto px-4 py-8">
          {userRole === "admin" && (
            <AdminDashboard
              leads={leads}
              pagination={pagination}
              filters={filters}
              analytics={finalAnalytics}
              teamMembers={teamMembers}
              currentUserId={user.id}
              isLoading={isLoadingLeads}
              onApproveLead={handleApproveLead}
              onRejectLead={handleRejectLead}
              onViewLead={handleViewLead}
              onEditLead={handleEditLead}
              onUpdateLead={handleUpdateLead}
              onCreateLead={handleCreateLead}
              onCreateEmployee={handleCreateEmployee}
              onAssignLeads={handleAssignLeads}
              onUnassignLeads={handleUnassignLeads}
              onDeleteLead={handleDeleteLead}
              onRefreshLeads={handleRefreshLeads}
              onPageChange={handlePageChange}
              onLimitChange={handleLimitChange}
              onSearchChange={handleSearchChange}
              onStatusChange={handleStatusChange}
              onOwnerChange={handleOwnerChange}
              onLeadTypeChange={handleLeadTypeChange}
              onSortByChange={handleSortByChange}
              onSortOrderChange={handleSortOrderChange}
              onClearFilters={handleClearFilters}
            />
          )}

          {userRole === "team_lead" && (
            <>
              <TeamLeadDashboard
                leads={leads.filter((l) => l.isApproved !== false)}
                pagination={pagination}
                filters={filters}
                currentUser={{id: user.id, username: user.name, email: user.email}}
                teamMembers={teamMembers}
                isLoading={isLoadingLeads}
                onAssignLeads={handleAssignLeads}
                onUnassignLeads={handleUnassignLeads}
                onViewLead={handleViewLead}
                onEditLead={handleEditLead}
                onUpdateLead={handleUpdateLead}
                onSubmitCallReview={handleCallReview}
                onRequestLead={() => setShowCreateModal(true)}
                onPageChange={handlePageChange}
                onLimitChange={handleLimitChange}
                onSearchChange={handleSearchChange}
                onStatusChange={handleStatusChange}
                onOwnerChange={handleOwnerChange}
                onLeadTypeChange={handleLeadTypeChange}
                onSortByChange={handleSortByChange}
                onSortOrderChange={handleSortOrderChange}
                onClearFilters={handleClearFilters}
              />
            </>
          )}

          {userRole === "employee" && (
            <EmployeeDashboard
              leads={leads.filter((l) => l.isApproved !== false)}
              pagination={pagination}
              filters={filters}
              currentUser={{name: user.name, id: user.id, email: user.email}}
              isLoading={isLoadingLeads}
              onRequestLead={() => setShowCreateModal(true)}
              onViewLead={handleViewLead}
              onEditLead={handleEditLead}
              onUpdateLead={handleUpdateLead}
              onSubmitCallReview={handleCallReview}
              teamMembers={teamMembers}
              onAssignLeads={handleAssignLeads}
              onPageChange={handlePageChange}
              onLimitChange={handleLimitChange}
              onSearchChange={handleSearchChange}
              onStatusChange={handleStatusChange}
              onLeadTypeChange={handleLeadTypeChange}
              onSortByChange={handleSortByChange}
              onSortOrderChange={handleSortOrderChange}
              onClearFilters={handleClearFilters}
            />
          )}

          {/* Debug section for unrecognized roles */}
          {userRole !== "admin" &&
            userRole !== "team_lead" &&
            userRole !== "employee" && (
              <div className="mb-4 p-4 bg-red-100 border border-red-300 rounded">
                <p className="text-sm text-red-800">Debug: Unrecognized Role</p>
                <p className="text-xs text-red-600">
                  Original Role: {user.role}, Mapped Role: {userRole}
                </p>
                <p className="text-xs text-red-600">
                  Available mappings: {Object.keys(roleMapping).join(", ")}
                </p>
              </div>
            )}
        </main>

        {/* Create Lead Modal */}
        <CreateLeadModal
          isOpen={showCreateModal}
          onOpenChange={setShowCreateModal}
          onCreateLead={handleCreateLead}
          userRole={userRole}
        />

        <Toaster />
        <Sonner />
        <ChatWidget />
      </div>
    </TooltipProvider>
  );
};

const App = () => {
  return (
    <UserProvider>
      <AppContent />
    </UserProvider>
  );
};

export default App;
