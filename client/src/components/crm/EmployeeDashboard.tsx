import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import LeadTable from "./LeadTable";
import CallReviewForm from "./CallReviewForm";
import { Lead } from "./LeadCard";
import StatusBadge from "./StatusBadge";
import { Send, User, Phone, Target, CheckCircle } from "lucide-react";

interface EmployeeDashboardProps {
  leads: Lead[];
  currentUser: any;
  onRequestLead?: () => void;
  onViewLead?: (lead: Lead) => void;
  onEditLead?: (lead: Lead) => void;
  onUpdateLead?: (leadId: string, updatedData: Partial<Lead>) => Promise<void>;
  onSubmitCallReview?: (leadId: string, reviewData: any) => void;
}

const EmployeeDashboard = ({ 
  leads, 
  currentUser, 
  onRequestLead, 
  onViewLead, 
  onEditLead,
  onUpdateLead,
  onSubmitCallReview 
}: EmployeeDashboardProps) => {
  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  const [selectedLeadForReview, setSelectedLeadForReview] = useState<Lead | null>(null);

  // Debug: Log all data
  console.log('Debug - All leads:', leads);
  console.log('Debug - Current user:', currentUser);

  // Filter leads assigned to current user  
  // For now, show all leads since the backend already filters by accessibleBy
  const myLeads = leads.filter(lead => {
    // The backend API already filters by accessibleBy relationship
    // So all returned leads should be accessible to the current user
    return true;
  });
  
  console.log('Debug - My leads:', myLeads);
  
  const pendingLeads = myLeads.filter(lead => lead.status === 'pending' || lead.status === 'NEW');
  const activeLeads = myLeads.filter(lead => 
    lead.status !== 'pending' && 
    lead.status !== 'lost' && 
    lead.status !== 'NOT_ATTENDED' && 
    lead.status !== 'DO_NOT_PICKUP' && 
    lead.status !== 'CLOSED'
  );
  
  console.log('Debug - Active leads:', activeLeads);
  console.log('Debug - Pending leads:', pendingLeads);

  const recentLeads = myLeads
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 3);

  const handleUpdateLead = async (leadId: string, updatedData: Partial<Lead>) => {
    try {
      await onUpdateLead?.(leadId, updatedData);
    } catch (error) {
      console.error('Error updating lead:', error);
      throw error;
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

  const stats = {
    total: myLeads.length,
    active: activeLeads.length,
    pending: pendingLeads.length,
    qualified: myLeads.filter(l => l.status === 'qualified' || l.status === 'IN_PIPELINE' || l.status === 'ATTENDED').length,
    totalValue: myLeads.reduce((sum, lead) => sum + (lead.value || 0), 0)
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {currentUser?.name}</p>
        </div>
        <Button onClick={onRequestLead} className="gradient-primary text-white shadow-glow">
          <Send className="h-4 w-4 mr-2" />
          Request New Lead
        </Button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
                <p className="text-sm text-muted-foreground">Calls Reviewed</p>
                <p className="text-2xl font-bold">12</p>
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

        <Card className="crm-card">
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
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="active" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="active">
            Active Leads ({activeLeads.length})
          </TabsTrigger>
          <TabsTrigger value="call-review" className="relative">
            <Phone className="h-4 w-4 mr-2" />
            Call Review
          </TabsTrigger>
          <TabsTrigger value="all">All My Leads</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Active Leads Table */}
            <div className="lg:col-span-2">
              <Card className="crm-card">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold">Active Leads</CardTitle>
                </CardHeader>
                <CardContent>
                  <LeadTable 
                    leads={activeLeads}
                    onViewDetails={onViewLead}
                    onEdit={onEditLead}
                    userRole="employee"
                    onSelectLead={setSelectedLeadForReview}
                  />
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card className="crm-card">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Recent Updates</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {recentLeads.length > 0 ? (
                  recentLeads.map((lead) => (
                    <div key={lead.id} className="p-3 bg-muted/30 rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="font-medium text-sm">{lead.name}</div>
                        <StatusBadge status={lead.status} />
                      </div>
                      <div className="text-xs text-muted-foreground">{lead.company}</div>
                      <div className="text-xs text-muted-foreground">
                        Updated {formatDate(lead.updatedAt)}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground text-sm">No recent activity</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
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
                  onViewDetails={onViewLead}
                  onEdit={onEditLead}
                  userRole="employee"
                  onSelectLead={setSelectedLeadForReview}
                  selectedLead={selectedLeadForReview}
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

        <TabsContent value="all">
          <Card className="crm-card">
            <CardHeader>
              <CardTitle className="text-lg font-semibold">All My Leads ({myLeads.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <LeadTable 
                leads={myLeads}
                onViewDetails={onViewLead}
                onEdit={onEditLead}
                userRole="employee"
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EmployeeDashboard;