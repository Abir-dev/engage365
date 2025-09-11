import { useState } from "react";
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
  UserX,
  ArrowRight
} from "lucide-react";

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

interface UnassignLeadModalProps {
  leads: Lead[];
  teamMembers: TeamMember[];
  isOpen: boolean;
  onClose: () => void;
  onUnassignLeads: (leadIds: string[], unassigneeId: string, notes?: string) => Promise<void>;
  userRole?: 'admin' | 'team_lead';
  isSubmitting?: boolean;
}

const UnassignLeadModal = ({ 
  leads, 
  teamMembers,
  isOpen, 
  onClose, 
  onUnassignLeads,
  userRole = 'admin',
  isSubmitting = false 
}: UnassignLeadModalProps) => {
  const [selectedUnassignee, setSelectedUnassignee] = useState<string>("");
  const [unassignmentNotes, setUnassignmentNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isValidating, setIsValidating] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!selectedUnassignee) {
      newErrors.unassignee = "Please select a team member to unassign leads from";
    }

    if (leads.length === 0) {
      newErrors.leads = "No leads selected for unassignment";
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
      await onUnassignLeads(leadIds, selectedUnassignee, unassignmentNotes || undefined);
      
      // Reset form
      setSelectedUnassignee("");
      setUnassignmentNotes("");
      setErrors({});
      onClose();
    } catch (error) {
      console.error("Error unassigning leads:", error);
    } finally {
      setIsValidating(false);
    }
  };

  const handleUnassigneeChange = (value: string) => {
    setSelectedUnassignee(value);
    if (errors.unassignee) {
      setErrors(prev => ({ ...prev, unassignee: "" }));
    }
  };

  // Get common users who have access to ALL selected leads
  const getCommonAccessibleUsers = () => {
    if (leads.length === 0) return [];
    
    // Start with users from the first lead
    let commonUsers = (leads[0] as any)?.accessibleBy || [];
    
    // Debug logging
    console.log('Lead 0 accessibleBy:', (leads[0] as any)?.accessibleBy);
    
    // Find intersection with users from other leads
    for (let i = 1; i < leads.length; i++) {
      const currentLeadUsers = (leads[i] as any)?.accessibleBy || [];
      console.log(`Lead ${i} accessibleBy:`, (leads[i] as any)?.accessibleBy);
      
      commonUsers = commonUsers.filter((user: any) => 
        currentLeadUsers.some((currentUser: any) => currentUser.id === user.id)
      );
    }
    
    console.log('Final common users:', commonUsers);
    return commonUsers;
  };

  const getUnassigneeInfo = (unassigneeId: string) => {
    return getCommonAccessibleUsers().find((user: any) => user.id === unassigneeId);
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

  const selectedUnassigneeInfo = selectedUnassignee ? getUnassigneeInfo(selectedUnassignee) : null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] bg-card max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="text-xl font-semibold flex items-center">
            <UserX className="h-5 w-5 mr-2 text-destructive" />
            Unassign Leads from Team Member
          </DialogTitle>
          <DialogDescription>
            Unassign {leads.length} selected lead{leads.length > 1 ? 's' : ''} from a team member. 
            Only users who have access to ALL selected leads are shown below.
            This will remove their access and transfer ownership back to the lead creator.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-2">
          <form onSubmit={handleSubmit} className="space-y-6">
          {/* Leads Summary */}
          <Card className="border-2 border-destructive/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-foreground flex items-center">
                  <Target className="h-4 w-4 mr-2" />
                  Leads to Unassign ({leads.length})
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
            <Label htmlFor="unassignee" className="text-sm font-medium">
              Unassign from Team Member <span className="text-red-500">*</span>
            </Label>
            
            <Select value={selectedUnassignee} onValueChange={handleUnassigneeChange}>
              <SelectTrigger className={errors.unassignee ? "border-red-500" : ""}>
                <SelectValue placeholder="Select a team member to unassign from..." />
              </SelectTrigger>
              <SelectContent className="max-h-[300px] overflow-y-auto">
                {getCommonAccessibleUsers().length > 0 ? (
                  getCommonAccessibleUsers().map((user: any) => {
                    const capacity = getCapacityStatus({ id: user.id, name: user.username, email: user.email, role: user.role } as TeamMember);
                    return (
                      <SelectItem key={user.id} value={user.id}>
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center space-x-2">
                            <UserX className="h-4 w-4" />
                            <div>
                              <div className="font-medium">{user.username}</div>
                              <div className="text-xs text-muted-foreground">{user.email}</div>
                            </div>
                          </div>
                          <Badge className={`text-xs ${capacity.color} ml-2`}>
                            {capacity.label}
                          </Badge>
                        </div>
                      </SelectItem>
                    );
                  })
                ) : (
                  <div className="p-2 text-sm text-muted-foreground text-center">
                    No common users found across all selected leads
                  </div>
                )}
              </SelectContent>
            </Select>
            
            {errors.unassignee && (
              <p className="text-sm text-red-500">{errors.unassignee}</p>
            )}
          </div>

          {/* Selected Unassignee Info */}
          {selectedUnassigneeInfo && (
            <Alert className="bg-orange/10 border-orange/20">
              <UserX className="h-4 w-4 text-orange-600" />
              <AlertDescription>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <strong>Unassigning from: {selectedUnassigneeInfo.name}</strong>
                    <Badge className={getCapacityStatus(selectedUnassigneeInfo).color}>
                      {leads.length} / 200 leads
                    </Badge>
                  </div>
                  <div className="flex items-center space-x-2 text-sm">
                    <Mail className="h-3 w-3" />
                    <span>{selectedUnassigneeInfo.email}</span>
                    <ArrowRight className="h-3 w-3 mx-2" />
                    <span className="capitalize">{selectedUnassigneeInfo.role.replace('_', ' ')}</span>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Unassignment Notes */}
          <div className="space-y-2">
            <Label htmlFor="unassignment-notes" className="text-sm font-medium">
              Unassignment Notes (Optional)
            </Label>
            <Textarea
              id="unassignment-notes"
              value={unassignmentNotes}
              onChange={(e) => setUnassignmentNotes(e.target.value)}
              placeholder="Add any notes about why these leads are being unassigned..."
              rows={3}
            />
          </div>

          {/* Warning */}
          <Alert className="bg-yellow/10 border-yellow/20">
            <AlertCircle className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-yellow-700">
              <strong>Warning:</strong> This action will remove the selected team member's access to these leads 
              and transfer ownership back to the lead creator. This action cannot be undone.
            </AlertDescription>
          </Alert>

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
            disabled={isSubmitting || isValidating || !selectedUnassignee}
            className="bg-destructive hover:bg-destructive/90 text-white min-w-[140px]"
            onClick={handleSubmit}
          >
            {isSubmitting || isValidating ? (
              <div className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Unassigning...
              </div>
            ) : (
              <>
                <UserX className="h-4 w-4 mr-2" />
                Unassign Lead{leads.length > 1 ? 's' : ''}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UnassignLeadModal;
