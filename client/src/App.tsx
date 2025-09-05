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
import { Lead } from "@/components/crm/LeadCard";
import { mockLeads, mockUsers, mockAnalytics } from "@/data/mockData";
import { UserProvider, useUser } from "./contexts/UserContext";

interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "team_lead" | "employee";
  department: string;
  avatar?: string;
}

const AppContent = () => {
  const { user, isAuthenticated, isLoading, logout } = useUser();
  const [leads, setLeads] = useState<Lead[]>(mockLeads);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [hasShownLoginSuccess, setHasShownLoginSuccess] = useState(false);

  // Show login success message when user first logs in
  useEffect(() => {
    if (isAuthenticated && user && !hasShownLoginSuccess && !isLoading) {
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
      setHasShownLoginSuccess(false);
    }
  }, [isAuthenticated]);

  const handleLogout = () => {
    logout();
    toast({
      title: "Logged out",
      description: "You have been successfully logged out.",
    });
  };

  const handleCreateLead = async (newLead: Partial<Lead>) => {
    const lead: Lead = {
      id: Math.random().toString(36).substr(2, 9),
      name: newLead.name!,
      email: newLead.email!,
      phone: newLead.phone || "",
      company: newLead.company!,
      status: (newLead.status as any) || "pending",
      createdAt: newLead.createdAt!,
      updatedAt: newLead.updatedAt!,
      source: newLead.source || "Website Form",
      value: newLead.value,
      priority: newLead.priority,
      notes: newLead.notes,
      owner: user?.role === "admin" ? undefined : user?.name,
    };

    setLeads((prev) => [lead, ...prev]);

    toast({
      title: "Lead Created",
      description: `${lead.name} has been ${
        lead.status === "pending"
          ? "submitted for approval"
          : "added to your leads"
      }`,
    });
  };

  const handleApproveLead = (leadId: string) => {
    setLeads((prev) =>
      prev.map((lead) =>
        lead.id === leadId
          ? {
              ...lead,
              status: "new" as any,
              updatedAt: new Date().toISOString(),
            }
          : lead
      )
    );

    const lead = leads.find((l) => l.id === leadId);
    toast({
      title: "Lead Approved",
      description: `${lead?.name} has been approved and is now active`,
    });
  };

  const handleRejectLead = (leadId: string) => {
    setLeads((prev) => prev.filter((lead) => lead.id !== leadId));

    const lead = leads.find((l) => l.id === leadId);
    toast({
      title: "Lead Rejected",
      description: `${lead?.name} has been rejected and removed`,
      variant: "destructive",
    });
  };

  const handleCreateEmployee = (employeeData: any) => {
    console.log("Creating employee:", employeeData);
    // In a real app, this would be handled by the backend
  };

  const handleCallReview = (leadId: string, reviewData: any) => {
    console.log("Call review submitted:", leadId, reviewData);
    // In a real app, this would be handled by the backend
  };

  const handleAssignLeads = async (leadIds: string[], assigneeId: string, notes?: string) => {
    const assignee = mockUsers.find((u) => u.id === assigneeId);

    setLeads((prev) =>
      prev.map((lead) =>
        leadIds.includes(lead.id)
          ? {
              ...lead,
              owner: assignee?.name,
              updatedAt: new Date().toISOString(),
            }
          : lead
      )
    );

    toast({
      title: "Leads Assigned",
      description: `${leadIds.length} lead(s) assigned to ${assignee?.name}`,
    });
  };

  const handleViewLead = (lead: Lead) => {
    toast({
      title: "Opening Lead Details",
      description: `Viewing details for ${lead.name}`,
    });
  };

  const handleEditLead = (lead: Lead) => {
    toast({
      title: "Edit Lead",
      description: `Editing ${lead.name}`,
    });
  };

  // Calculate analytics based on current leads
  const analytics = {
    totalLeads: leads.length,
    newLeads: leads.filter((l) => l.status === "new").length,
    qualifiedLeads: leads.filter((l) => l.status === "qualified").length,
    contactedLeads: leads.filter((l) => l.status === "contacted").length,
    lostLeads: leads.filter((l) => l.status === "lost").length,
    pendingLeads: leads.filter((l) => l.status === "pending").length,
    totalValue: leads.reduce((sum, lead) => sum + (lead.value || 0), 0),
    conversionRate:
      Math.round(
        (leads.filter((l) => l.status === "qualified").length / leads.length) *
          100
      ) || 0,
  };

  // Team members for team lead dashboard
  const teamMembers = mockUsers.filter((u) => u.role === "employee");

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  console.log(user, isAuthenticated);
  
  if (!isAuthenticated || !user) {
    return <LoginForm />;
  }

  // Convert user role from context to match the expected format
  const roleMapping: Record<string, "admin" | "team_lead" | "employee"> = {
    'ADMIN': 'admin',
    'TEAM_LEAD': 'team_lead',
    'SUB_ADMIN': 'admin', // Treat sub_admin as admin for now
    'EMPLOYEE': 'employee'
  };
  
  const userRole = roleMapping[user.role] || 'employee';
  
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
                <img src="/logout.png" alt="Logout" className="w-7 h-7 cursor-pointer hover:text-red-500 transition-colors duration-200 ease-in-out rounded-full" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="container mx-auto px-4 py-8">
          {userRole === "admin" && (
            <AdminDashboard
              leads={leads}
              analytics={analytics}
              teamMembers={teamMembers}
              onApproveLead={handleApproveLead}
              onRejectLead={handleRejectLead}
              onViewLead={handleViewLead}
              onEditLead={handleEditLead}
              onCreateLead={handleCreateLead}
              onCreateEmployee={handleCreateEmployee}
              onAssignLeads={handleAssignLeads}
            />
          )}

          {userRole === "team_lead" && (
            <>
              <div className="mb-4 p-4 bg-yellow-100 border border-yellow-300 rounded">
                <p className="text-sm text-yellow-800">Debug: Team Lead Dashboard Loading</p>
                <p className="text-xs text-yellow-600">User: {user.name}, Role: {user.role}, Mapped: {userRole}</p>
              </div>
              <TeamLeadDashboard
                leads={leads}
                currentUser={user}
                teamMembers={teamMembers}
                onAssignLeads={handleAssignLeads}
                onViewLead={handleViewLead}
                onEditLead={handleEditLead}
                onSubmitCallReview={handleCallReview}
              />
            </>
          )}

          {userRole === "employee" && (
            <EmployeeDashboard
              leads={leads}
              currentUser={user}
              onRequestLead={() => setShowCreateModal(true)}
              onViewLead={handleViewLead}
              onEditLead={handleEditLead}
              onSubmitCallReview={handleCallReview}
            />
          )}

          {/* Debug section for unrecognized roles */}
          {userRole !== "admin" && userRole !== "team_lead" && userRole !== "employee" && (
            <div className="mb-4 p-4 bg-red-100 border border-red-300 rounded">
              <p className="text-sm text-red-800">Debug: Unrecognized Role</p>
              <p className="text-xs text-red-600">Original Role: {user.role}, Mapped Role: {userRole}</p>
              <p className="text-xs text-red-600">Available mappings: {Object.keys(roleMapping).join(', ')}</p>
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