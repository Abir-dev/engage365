import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Users, 
  User, 
  MapPin, 
  Search, 
  Filter,
  ChevronDown,
  ChevronRight,
  Phone,
  Mail,
  Building,
  Calendar,
  TrendingUp,
  UserCheck,
  AlertCircle,
  Target,
  Activity,
  RefreshCw
} from "lucide-react";
import { Lead } from "@/services/leadsService";
import { TeamMember } from "./AssignLeadModal";
import StatusBadge from "./StatusBadge";
import DragDropLeadItem from "./DragDropLeadItem";

interface TeamMemberWithLeads extends TeamMember {
  leads: Lead[];
  leadCount: number;
  activeLeadCount: number;
  totalValue: number;
  conversionRate: number;
  lastActivity: string;
}

interface LeadMappingModalProps {
  leads: Lead[];
  teamMembers: TeamMember[];
  isOpen: boolean;
  onClose: () => void;
  onReassignLead?: (leadId: string, fromUserId: string, toUserId: string) => Promise<void>;
  onBulkReassign?: (leadIds: string[], fromUserId: string, toUserId: string) => Promise<void>;
  userRole?: 'admin' | 'team_lead';
  isLoading?: boolean;
}

const LeadMappingModal = ({
  leads,
  teamMembers,
  isOpen,
  onClose,
  onReassignLead,
  onBulkReassign,
  userRole = 'admin',
  isLoading = false
}: LeadMappingModalProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMember, setSelectedMember] = useState<string | null>(null);
  const [expandedMembers, setExpandedMembers] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<'overview' | 'detailed' | 'control'>('overview');
  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  const [targetMember, setTargetMember] = useState<string>("");
  const [draggedLead, setDraggedLead] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);

  // Process team members with their assigned leads
  const teamMembersWithLeads: TeamMemberWithLeads[] = (teamMembers || []).map(member => {
    const memberLeads = (leads || []).filter(lead => {
      const ownerId = typeof lead.owner === 'object' ? lead.owner?.id : lead.owner;
      return ownerId === member.id;
    });

    const activeLeads = memberLeads.filter(lead => 
      !['CLOSED', 'DO_NOT_PICKUP'].includes(lead.currentStatus || lead.status || '')
    );

    const totalValue = memberLeads.reduce((sum, lead) => sum + (lead.value || 0), 0);
    const conversionRate = memberLeads.length > 0 
      ? (memberLeads.filter(lead => lead.currentStatus === 'CLOSED' || lead.status === 'CLOSED').length / memberLeads.length) * 100 
      : 0;

    // Get most recent activity
    const sortedLeads = memberLeads.sort((a, b) => 
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    const lastActivity = sortedLeads.length > 0 ? sortedLeads[0].updatedAt : new Date().toISOString();

    return {
      ...member,
      leads: memberLeads,
      leadCount: memberLeads.length,
      activeLeadCount: activeLeads.length,
      totalValue,
      conversionRate,
      lastActivity
    };
  });

  // Filter team members based on search
  const filteredMembers = teamMembersWithLeads.filter(member =>
    (member.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (member.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (member.username || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Unassigned leads (owned by admin or no owner)
  const unassignedLeads = (leads || []).filter(lead => {
    const ownerId = typeof lead.owner === 'object' ? lead.owner?.id : lead.owner;
    return !ownerId || !(teamMembers || []).some(member => member.id === ownerId);
  });

  // Statistics
  const totalAssignedLeads = teamMembersWithLeads.reduce((sum, member) => sum + member.leadCount, 0);
  const averageLeadsPerMember = (teamMembers || []).length > 0 ? totalAssignedLeads / (teamMembers || []).length : 0;
  const overloadedMembers = teamMembersWithLeads.filter(member => member.leadCount > averageLeadsPerMember * 1.5);

  const toggleMemberExpansion = (memberId: string) => {
    const newExpanded = new Set(expandedMembers);
    if (newExpanded.has(memberId)) {
      newExpanded.delete(memberId);
    } else {
      newExpanded.add(memberId);
    }
    setExpandedMembers(newExpanded);
  };

  const handleLeadSelection = (leadId: string, checked: boolean) => {
    setSelectedLeads(prev => 
      checked 
        ? [...prev, leadId]
        : prev.filter(id => id !== leadId)
    );
  };

  const handleBulkReassign = async () => {
    if (selectedLeads.length === 0 || !targetMember) return;
    
    try {
      // Find the source member (assuming all selected leads are from the same member)
      const firstLead = leads.find(lead => selectedLeads.includes(lead.id));
      const sourceUserId = typeof firstLead?.owner === 'object' ? firstLead.owner?.id : firstLead?.owner;
      
      if (sourceUserId && onBulkReassign) {
        await onBulkReassign(selectedLeads, sourceUserId, targetMember);
        setSelectedLeads([]);
        setTargetMember("");
      }
    } catch (error) {
      console.error('Error in bulk reassignment:', error);
    }
  };

  const getWorkloadColor = (leadCount: number, average: number) => {
    if (leadCount > average * 1.5) return 'text-red-600 bg-red-50';
    if (leadCount > average * 1.2) return 'text-yellow-600 bg-yellow-50';
    return 'text-green-600 bg-green-50';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Drag and drop handlers
  const handleDragStart = (leadId: string) => {
    setDraggedLead(leadId);
  };

  const handleDragEnd = () => {
    setDraggedLead(null);
    setDropTarget(null);
  };

  const handleDragOver = (e: React.DragEvent, memberId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDropTarget(memberId);
  };

  const handleDragLeave = () => {
    setDropTarget(null);
  };

  const handleDrop = async (e: React.DragEvent, targetMemberId: string) => {
    e.preventDefault();
    
    if (!draggedLead) return;

    const lead = leads.find(l => l.id === draggedLead);
    if (!lead) return;

    const currentOwnerId = typeof lead.owner === 'object' ? lead.owner?.id : lead.owner;
    if (currentOwnerId === targetMemberId) return; // Same owner

    try {
      if (onReassignLead && currentOwnerId) {
        await onReassignLead(draggedLead, currentOwnerId, targetMemberId);
      }
    } catch (error) {
      console.error('Error in drag-drop reassignment:', error);
    } finally {
      setDraggedLead(null);
      setDropTarget(null);
    }
  };

  // Early return if no data
  if (!teamMembers || teamMembers.length === 0) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[600px] bg-card">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold flex items-center">
              <MapPin className="h-5 w-5 mr-2 text-primary" />
              Lead Assignment Mapping
            </DialogTitle>
            <DialogDescription>
              No team members found. Please add team members first to use the lead mapping system.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end pt-4">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[1200px] bg-card max-h-[95vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="text-2xl font-semibold flex items-center">
            <MapPin className="h-6 w-6 mr-2 text-primary" />
            Lead Assignment Mapping & Control
          </DialogTitle>
          <DialogDescription>
            View and manage lead assignments across your team. Monitor workload distribution and reassign leads as needed.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as any)} className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-3 mb-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="detailed">Detailed View</TabsTrigger>
              <TabsTrigger value="control">Control Center</TabsTrigger>
            </TabsList>

            {/* Search and Filter Bar */}
            <div className="flex items-center space-x-4 mb-4 flex-shrink-0">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search team members..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>

            <TabsContent value="overview" className="flex-1 overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
                {/* Statistics Panel */}
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center">
                        <Activity className="h-5 w-5 mr-2" />
                        Team Statistics
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-primary">{teamMembers.length}</div>
                          <div className="text-sm text-muted-foreground">Team Members</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">{totalAssignedLeads}</div>
                          <div className="text-sm text-muted-foreground">Assigned Leads</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600">{unassignedLeads.length}</div>
                          <div className="text-sm text-muted-foreground">Unassigned</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-orange-600">{overloadedMembers.length}</div>
                          <div className="text-sm text-muted-foreground">Overloaded</div>
                        </div>
                      </div>
                      
                      <div className="pt-4 border-t">
                        <div className="text-sm text-muted-foreground mb-2">Average Leads/Member</div>
                        <div className="text-xl font-semibold">{averageLeadsPerMember.toFixed(1)}</div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Unassigned Leads */}
                  {unassignedLeads.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg flex items-center">
                          <AlertCircle className="h-5 w-5 mr-2 text-yellow-600" />
                          Unassigned Leads ({unassignedLeads.length})
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ScrollArea className="h-48">
                          <div className="space-y-2">
                            {unassignedLeads.map(lead => (
                              <div key={lead.id} className="p-2 border rounded-lg bg-yellow-50">
                                <div className="font-medium text-sm">{lead.customerName || lead.name}</div>
                                <div className="text-xs text-muted-foreground">{lead.emailId || lead.email}</div>
                                <StatusBadge status={lead.currentStatus || lead.status} size="sm" />
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </CardContent>
                    </Card>
                  )}
                </div>

                {/* Team Members List */}
                <div className="lg:col-span-2">
                  <ScrollArea className="h-[600px]">
                    <div className="space-y-4">
                      {filteredMembers.map((member) => (
                        <Card key={member.id} className="hover:shadow-md transition-shadow">
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <Avatar>
                                  <AvatarImage src={member.avatar} />
                                  <AvatarFallback>{(member.name || 'U').charAt(0).toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <div>
                                  <div className="font-semibold">{member.name || 'Unknown'}</div>
                                  <div className="text-sm text-muted-foreground">{member.email || 'No email'}</div>
                                  <Badge variant="outline" className="mt-1 capitalize">
                                    {(member.role || 'unknown').replace('_', ' ')}
                                  </Badge>
                                </div>
                              </div>
                              <div className="text-right space-y-1">
                                <Badge className={getWorkloadColor(member.leadCount, averageLeadsPerMember)}>
                                  {member.leadCount} leads
                                </Badge>
                                <div className="text-xs text-muted-foreground">
                                  {member.activeLeadCount} active
                                </div>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent>
                            <div className="grid grid-cols-3 gap-4 text-center">
                              <div>
                                <div className="text-lg font-semibold text-green-600">
                                  ${member.totalValue.toLocaleString()}
                                </div>
                                <div className="text-xs text-muted-foreground">Total Value</div>
                              </div>
                              <div>
                                <div className="text-lg font-semibold text-blue-600">
                                  {member.conversionRate.toFixed(1)}%
                                </div>
                                <div className="text-xs text-muted-foreground">Conversion</div>
                              </div>
                              <div>
                                <div className="text-lg font-semibold text-purple-600">
                                  {formatDate(member.lastActivity)}
                                </div>
                                <div className="text-xs text-muted-foreground">Last Activity</div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="detailed" className="flex-1 overflow-hidden">
              <div className="flex h-full space-x-6">
                {/* Team Members List */}
                <div className="w-1/3">
                  <Card className="h-full">
                    <CardHeader>
                      <CardTitle className="text-lg">Team Members</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      <ScrollArea className="h-[500px]">
                        <div className="space-y-2 p-4">
                          {filteredMembers.map((member) => (
                            <div
                              key={member.id}
                              className={`p-3 rounded-lg cursor-pointer transition-colors ${
                                selectedMember === member.id 
                                  ? 'bg-primary/10 border-primary border' 
                                  : 'hover:bg-muted/50 border border-transparent'
                              } ${
                                dropTarget === member.id && draggedLead 
                                  ? 'border-2 border-blue-400 border-dashed bg-blue-50' 
                                  : ''
                              }`}
                              onClick={() => setSelectedMember(member.id)}
                              onDragOver={(e) => handleDragOver(e, member.id)}
                              onDragLeave={handleDragLeave}
                              onDrop={(e) => handleDrop(e, member.id)}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                  <Avatar className="h-8 w-8">
                                    <AvatarFallback className="text-xs">
                                      {(member.name || 'U').charAt(0).toUpperCase()}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <div className="font-medium text-sm">{member.name || 'Unknown'}</div>
                                    <div className="text-xs text-muted-foreground">
                                      {member.leadCount} leads
                                    </div>
                                  </div>
                                </div>
                                <Badge className={getWorkloadColor(member.leadCount, averageLeadsPerMember)}>
                                  {member.leadCount}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                </div>

                {/* Selected Member's Leads */}
                <div className="w-2/3">
                  {selectedMember ? (
                    <Card className="h-full">
                      <CardHeader>
                        <CardTitle className="text-lg flex items-center">
                          <User className="h-5 w-5 mr-2" />
                          {filteredMembers.find(m => m.id === selectedMember)?.name}'s Leads
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <ScrollArea className="h-[500px]">
                          <div className="space-y-2 p-4">
                            {filteredMembers
                              .find(m => m.id === selectedMember)
                              ?.leads.map((lead) => (
                                <DragDropLeadItem
                                  key={lead.id}
                                  lead={lead}
                                  isDragging={draggedLead === lead.id}
                                  isDropTarget={false}
                                  onDragStart={handleDragStart}
                                  onDragEnd={handleDragEnd}
                                  onDrop={async (leadId, targetUserId) => {
                                    const currentOwnerId = typeof lead.owner === 'object' ? lead.owner?.id : lead.owner;
                                    if (onReassignLead && currentOwnerId) {
                                      await onReassignLead(leadId, currentOwnerId, targetUserId);
                                    }
                                  }}
                                  teamMembers={teamMembers}
                                />
                              )) || []}
                          </div>
                        </ScrollArea>
                      </CardContent>
                    </Card>
                  ) : (
                    <Card className="h-full">
                      <CardContent className="flex items-center justify-center h-full">
                        <div className="text-center">
                          <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                          <p className="text-muted-foreground">Select a team member to view their leads</p>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="control" className="flex-1 overflow-hidden">
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center">
                      <Target className="h-5 w-5 mr-2" />
                      Lead Control Center
                    </CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      Select leads to reassign between team members
                    </p>
                  </CardHeader>
                  <CardContent>
                    {selectedLeads.length > 0 && (
                      <div className="mb-4 p-4 bg-blue-50 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">{selectedLeads.length} leads selected</div>
                            <div className="text-sm text-muted-foreground">
                              Ready for reassignment
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <select
                              value={targetMember}
                              onChange={(e) => setTargetMember(e.target.value)}
                              className="px-3 py-1 border rounded"
                            >
                              <option value="">Select target member...</option>
                              {teamMembers.map(member => (
                                <option key={member.id} value={member.id}>
                                  {member.name || 'Unknown'} ({filteredMembers.find(m => m.id === member.id)?.leadCount || 0} leads)
                                </option>
                              ))}
                            </select>
                            <Button 
                              onClick={handleBulkReassign}
                              disabled={!targetMember || selectedLeads.length === 0}
                              size="sm"
                            >
                              Reassign
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}

                    <ScrollArea className="h-[400px]">
                      <div className="space-y-4">
                        {filteredMembers.map((member) => (
                          <div key={member.id} className="border rounded-lg">
                            <div 
                              className="p-4 cursor-pointer hover:bg-muted/30"
                              onClick={() => toggleMemberExpansion(member.id)}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                  {expandedMembers.has(member.id) ? (
                                    <ChevronDown className="h-4 w-4" />
                                  ) : (
                                    <ChevronRight className="h-4 w-4" />
                                  )}
                                  <Avatar className="h-8 w-8">
                                    <AvatarFallback>{(member.name || 'U').charAt(0).toUpperCase()}</AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <div className="font-medium">{member.name || 'Unknown'}</div>
                                    <div className="text-sm text-muted-foreground">{member.email || 'No email'}</div>
                                  </div>
                                </div>
                                <Badge className={getWorkloadColor(member.leadCount, averageLeadsPerMember)}>
                                  {member.leadCount} leads
                                </Badge>
                              </div>
                            </div>

                            {expandedMembers.has(member.id) && (
                              <div className="border-t p-4">
                                <div className="space-y-2">
                                  {member.leads.map((lead) => (
                                    <div key={lead.id} className="flex items-center justify-between p-2 hover:bg-muted/30 rounded">
                                      <div className="flex items-center space-x-3">
                                        <input
                                          type="checkbox"
                                          checked={selectedLeads.includes(lead.id)}
                                          onChange={(e) => handleLeadSelection(lead.id, e.target.checked)}
                                          className="rounded"
                                        />
                                        <div>
                                          <div className="font-medium text-sm">{lead.customerName || lead.name}</div>
                                          <div className="text-xs text-muted-foreground">{lead.emailId || lead.email}</div>
                                        </div>
                                      </div>
                                      <StatusBadge status={lead.currentStatus || lead.status} size="sm" />
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 flex justify-end space-x-3 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LeadMappingModal;
