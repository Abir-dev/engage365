import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import { Lead } from "./LeadCard";
import { 
  Users, 
  User, 
  Building2, 
  Mail, 
  Target,
  AlertCircle,
  Check,
  X,
  UserCheck,
  ArrowRight
} from "lucide-react";
import { fetchAssignableUsers } from "@/services/leadsService";

export interface TeamMember {
  id: string;
  name: string;
  username: string;
  email: string;
  role: 'team_lead' | 'employee';
  avatar?: string;
  currentLeads?: number;
  maxCapacity?: number;
}

interface AssignLeadModalProps {
  leads: Lead[];
  teamMembers: TeamMember[];
  isOpen: boolean;
  onClose: () => void;
  onAssignLeads: (leadIds: string[], assigneeId: string, notes?: string) => Promise<void>;
  userRole?: 'admin' | 'team_lead';
  isSubmitting?: boolean;
}

const AssignLeadModal = ({ 
  leads, 
  teamMembers,
  isOpen, 
  onClose, 
  onAssignLeads,
  userRole = 'admin',
  isSubmitting = false 
}: AssignLeadModalProps) => {
  const [selectedAssignee, setSelectedAssignee] = useState<string>("");
  const [assignmentNotes, setAssignmentNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isValidating, setIsValidating] = useState(false);
  const [filteredTeamMembers, setFilteredTeamMembers] = useState(teamMembers);

  useEffect(() => {
    (async () => {
      try {
        const currentUserId = localStorage.getItem('current_user_id') || '';
        if (!currentUserId) return;
        const { users, prioritized } = await fetchAssignableUsers(currentUserId);
        const map = new Map(users.map(u => [u.id, u]));
        const filtered = teamMembers.filter(m => map.has(m.id));
        filtered.sort((a, b) => {
          const ai = prioritized.indexOf(a.id);
          const bi = prioritized.indexOf(b.id);
          const av = ai === -1 ? Number.MAX_SAFE_INTEGER : ai;
          const bv = bi === -1 ? Number.MAX_SAFE_INTEGER : bi;
          return av - bv;
        });
        setFilteredTeamMembers(filtered);
      } catch {
        setFilteredTeamMembers(teamMembers);
      }
    })();
  }, [isOpen, teamMembers]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!selectedAssignee) {
      newErrors.assignee = "Please select a team member to assign leads to";
    }

    if (leads.length === 0) {
      newErrors.leads = "No leads selected for assignment";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsValidating(true);
    
    try {
      const leadIds = leads.map(lead => lead.id);
      await onAssignLeads(leadIds, selectedAssignee, assignmentNotes || undefined);
      
      // Reset form
      setSelectedAssignee("");
      setAssignmentNotes("");
      setErrors({});
      onClose();
    } catch (error) {
      console.error("Error assigning leads:", error);
    } finally {
      setIsValidating(false);
    }
  };

  const handleAssigneeChange = (value: string) => {
    setSelectedAssignee(value);
    if (errors.assignee) {
      setErrors(prev => ({ ...prev, assignee: "" }));
    }
  };

  const getAssigneeInfo = (assigneeId: string) => {
    return teamMembers.find(member => member.id === assigneeId);
  };

  const getCapacityStatus = (member: TeamMember) => {
    const selected = leads.length; // Number of selected leads
    const total = 200; // Fixed total leads in dashboard
    const percentage = Math.round((selected / total) * 100);
    
    if (percentage >= 90) {
      return { status: 'high', color: 'text-red-600 bg-red-50', label: 'High Load' };
    } else if (percentage >= 70) {
      return { status: 'medium', color: 'text-yellow-600 bg-yellow-50', label: 'Moderate Load' };
    } else {
      return { status: 'low', color: 'text-green-600 bg-green-50', label: 'Available' };
    }
  };

  const getTotalValue = () => {
    return leads.reduce((sum, lead) => sum + (lead.value || 0), 0);
  };

  const selectedAssigneeInfo = selectedAssignee ? getAssigneeInfo(selectedAssignee) : null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] bg-card max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="text-xl font-semibold flex items-center">
            <Users className="h-5 w-5 mr-2 text-primary" />
            Assign Leads to Team Member
          </DialogTitle>
          <DialogDescription>
            Assign {leads.length} selected lead{leads.length > 1 ? 's' : ''} to a team member. 
            This will transfer ownership and responsibility.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-2">
          <form onSubmit={handleSubmit} className="space-y-6">
          {/* Leads Summary */}
          <Card className="border-2 border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-foreground flex items-center">
                  <Target className="h-4 w-4 mr-2" />
                  Leads to Assign ({leads.length})
                </h3>
                {getTotalValue() > 0 && (
                  <Badge variant="secondary" className="px-3">
                    Total Value: ${getTotalValue().toLocaleString()}
                  </Badge>
                )}
              </div>
              
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {leads.slice(0, 5).map((lead) => (
                  <div key={lead.id} className="flex items-center justify-between p-2 bg-muted/30 rounded">
                    <div className="flex items-center space-x-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <span className="text-sm font-medium">{lead.name}</span>
                        <span className="text-xs text-muted-foreground ml-2">({lead.company})</span>
                      </div>
                    </div>
                    {lead.value && (
                      <span className="text-sm font-medium text-success">
                        ${lead.value.toLocaleString()}
                      </span>
                    )}
                  </div>
                ))}
                
                {leads.length > 5 && (
                  <div className="text-center text-sm text-muted-foreground py-2">
                    ... and {leads.length - 5} more lead{leads.length - 5 > 1 ? 's' : ''}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Team Member Selection */}
          <div className="space-y-3">
            <Label htmlFor="assignee" className="text-sm font-medium">
              Assign to Team Member <span className="text-red-500">*</span>
            </Label>
            
            <Select value={selectedAssignee} onValueChange={handleAssigneeChange}>
              <SelectTrigger className={errors.assignee ? "border-red-500" : ""}>
                <SelectValue placeholder="Select a team member..." />
              </SelectTrigger>
              <SelectContent className="max-h-[300px] overflow-y-auto">
                {(filteredTeamMembers.length ? filteredTeamMembers : teamMembers).map((member) => {
                  const capacity = getCapacityStatus(member);
                  return (
                    <SelectItem key={member.id} value={member.id}>
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center space-x-2">
                          <UserCheck className="h-4 w-4" />
                          <div>
                            <div className="font-medium">{member.name}</div>
                            <div className="text-xs text-muted-foreground">{member.email}</div>
                          </div>
                        </div>
                        <Badge className={`text-xs ${capacity.color} ml-2`}>
                          {capacity.label}
                        </Badge>
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            
            {errors.assignee && (
              <p className="text-sm text-red-500">{errors.assignee}</p>
            )}
          </div>

          {/* Selected Assignee Info */}
          {selectedAssigneeInfo && (
            <Alert className="bg-blue/10 border-blue/20">
              <User className="h-4 w-4 text-blue" />
              <AlertDescription>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <strong>Assigning to: {selectedAssigneeInfo.name}</strong>
                    <Badge className={getCapacityStatus(selectedAssigneeInfo).color}>
                      {leads.length} / 200 leads
                    </Badge>
                  </div>
                  <div className="flex items-center space-x-2 text-sm">
                    <Mail className="h-3 w-3" />
                    <span>{selectedAssigneeInfo.email}</span>
                    <ArrowRight className="h-3 w-3 mx-2" />
                    <span className="capitalize">{selectedAssigneeInfo.role.replace('_', ' ')}</span>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Assignment Notes */}
          <div className="space-y-2">
            <Label htmlFor="assignment-notes" className="text-sm font-medium">
              Assignment Notes (Optional)
            </Label>
            <Textarea
              id="assignment-notes"
              value={assignmentNotes}
              onChange={(e) => setAssignmentNotes(e.target.value)}
              placeholder="Add any special instructions or context for the assigned team member..."
              rows={3}
            />
          </div>

          {/* Capacity Warning */}
          {selectedAssigneeInfo && getCapacityStatus(selectedAssigneeInfo).status === 'high' && (
            <Alert className="bg-yellow/10 border-yellow/20">
              <AlertCircle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-700">
                <strong>High Capacity Warning:</strong> This team member is currently handling a high number of leads. 
                Consider redistributing workload or assigning to someone with more availability.
              </AlertDescription>
            </Alert>
          )}

          </form>
        </div>

        {/* Form Actions - Fixed at bottom */}
        <div className="flex-shrink-0 flex justify-end space-x-3 pt-4 border-t bg-card">
          <Button 
            type="button" 
            variant="outline" 
            onClick={onClose}
            disabled={isSubmitting || isValidating}
          >
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button 
            type="submit" 
            disabled={isSubmitting || isValidating || !selectedAssignee}
            className="gradient-primary text-white min-w-[140px]"
            onClick={handleSubmit}
          >
            {isSubmitting || isValidating ? (
              <div className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Assigning...
              </div>
            ) : (
              <>
                <Check className="h-4 w-4 mr-2" />
                Assign Lead{leads.length > 1 ? 's' : ''}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AssignLeadModal;
