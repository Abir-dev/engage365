import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import AnalyticsCards from "./AnalyticsCards";
import LeadsChart from "./LeadsChart";
import LeadTable from "./LeadTable";
import CreateLeadModal from "./CreateLeadModal";
import CreateEmployeeModal from "./CreateEmployeeModal";
import StatusBadge, { LeadStatus } from "./StatusBadge";
import { Lead } from "./LeadCard";
import { CheckCircle, XCircle, Clock, Users, AlertTriangle, Plus, UserPlus, Settings } from "lucide-react";

interface AdminDashboardProps {
  leads: Lead[];
  analytics: any;
  teamMembers: any[];
  onApproveLead?: (leadId: string) => void;
  onRejectLead?: (leadId: string) => void;
  onViewLead?: (lead: Lead) => void;
  onEditLead?: (lead: Lead) => void;
  onCreateLead?: (leadData: any) => void;
  onCreateEmployee?: (employeeData: any) => void;
  onAssignLeads?: (leadIds: string[], assigneeId: string) => void;
}

const AdminDashboard = ({ 
  leads, 
  analytics,
  teamMembers,
  onApproveLead, 
  onRejectLead, 
  onViewLead, 
  onEditLead,
  onCreateLead,
  onCreateEmployee,
  onAssignLeads 
}: AdminDashboardProps) => {
  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  const [assigneeId, setAssigneeId] = useState<string>("");

  const pendingLeads = leads.filter(lead => lead.status === 'pending');
  const recentActivity = leads
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  const statusData = [
    { status: 'new' as LeadStatus, count: leads.filter(l => l.status === 'new').length },
    { status: 'contacted' as LeadStatus, count: leads.filter(l => l.status === 'contacted').length },
    { status: 'qualified' as LeadStatus, count: leads.filter(l => l.status === 'qualified').length },
    { status: 'lost' as LeadStatus, count: leads.filter(l => l.status === 'lost').length },
    { status: 'pending' as LeadStatus, count: leads.filter(l => l.status === 'pending').length },
  ];

  const handleBulkApprove = () => {
    selectedLeads.forEach(leadId => {
      onApproveLead?.(leadId);
    });
    setSelectedLeads([]);
  };

  const handleBulkAssign = () => {
    if (selectedLeads.length > 0 && assigneeId) {
      onAssignLeads?.(selectedLeads, assigneeId);
      setSelectedLeads([]);
      setAssigneeId("");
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage leads, approve requests, and monitor performance</p>
        </div>
        <div className="flex items-center space-x-3">
          <Badge variant="outline" className="px-3 py-1">
            <Clock className="h-4 w-4 mr-2" />
            {pendingLeads.length} Pending Approval
          </Badge>
          <CreateLeadModal onCreateLead={onCreateLead} userRole="admin" />
          <CreateEmployeeModal onCreateEmployee={onCreateEmployee} />
        </div>
      </div>

      {/* Analytics Cards */}
      <AnalyticsCards data={analytics} />

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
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
          <TabsTrigger value="all-leads">All Leads</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Charts */}
            <div className="lg:col-span-2">
              <LeadsChart statusData={statusData} />
            </div>

            {/* Recent Activity */}
            <Card className="crm-card">
              <CardHeader>
                <CardTitle className="text-lg font-semibold flex items-center">
                  <AlertTriangle className="h-5 w-5 mr-2 text-primary" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {recentActivity.map((lead) => (
                  <div key={lead.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                    <div className="space-y-1">
                      <div className="font-medium text-sm">{lead.name}</div>
                      <div className="text-xs text-muted-foreground">{lead.company}</div>
                      <StatusBadge status={lead.status} />
                    </div>
                    <div className="text-xs text-muted-foreground text-right">
                      {formatDate(lead.updatedAt)}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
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
                    <Button size="sm" variant="outline" onClick={handleBulkApprove}>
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
                    <div key={lead.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors">
                      <div className="flex items-center space-x-4">
                        <input
                          type="checkbox"
                          checked={selectedLeads.includes(lead.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedLeads([...selectedLeads, lead.id]);
                            } else {
                              setSelectedLeads(selectedLeads.filter(id => id !== lead.id));
                            }
                          }}
                          className="rounded"
                        />
                        <div>
                          <div className="font-medium">{lead.name}</div>
                          <div className="text-sm text-muted-foreground">{lead.email} • {lead.company}</div>
                          <div className="text-xs text-muted-foreground mt-1">
                            Created {formatDate(lead.createdAt)}
                            {lead.value && ` • Est. Value: $${lead.value.toLocaleString()}`}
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
                  <p className="text-muted-foreground">No leads pending approval</p>
                </div>
              )}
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
                  </CardTitle>
                  <p className="text-muted-foreground text-sm mt-1">
                    Manage and assign leads to team members
                  </p>
                </div>
                {selectedLeads.length > 0 && (
                  <div className="flex items-center space-x-2">
                    <Select value={assigneeId} onValueChange={setAssigneeId}>
                      <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Select assignee" />
                      </SelectTrigger>
                      <SelectContent>
                        {teamMembers?.map((member) => (
                          <SelectItem key={member.id} value={member.id}>
                            {member.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button size="sm" onClick={handleBulkAssign} disabled={!assigneeId}>
                      <Settings className="h-4 w-4 mr-2" />
                      Assign ({selectedLeads.length})
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <LeadTable 
                leads={leads}
                onViewDetails={onViewLead}
                onEdit={onEditLead}
                showBulkActions={true}
                userRole="admin"
                selectedLeads={selectedLeads}
                onSelectMultiple={setSelectedLeads}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <LeadsChart statusData={statusData} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminDashboard;