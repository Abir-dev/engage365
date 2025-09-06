import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Lead as LeadCardType } from "./LeadCard";
import { Lead } from "@/services/leadsService";
import { Edit, Building2, User, Mail, Phone, AlertCircle } from "lucide-react";
import { LeadStatus, PrismaLeadStatus } from "./StatusBadge";
import { useUser } from "@/contexts/UserContext";
import { updateLead } from "@/services/leadsService";
import { toast } from "@/hooks/use-toast";

// Mapping between frontend LeadStatus and PrismaLeadStatus
const statusMapping: Record<LeadStatus, PrismaLeadStatus> = {
  'new': 'NEW',
  'contacted': 'ALREADY_CONTACTED',
  'qualified': 'IN_PIPELINE',
  'lost': 'NOT_ATTENDED',
  'pending': 'CALL_AGAIN'
};

const reverseStatusMapping: Record<PrismaLeadStatus, LeadStatus> = {
  'NEW': 'new',
  'ALREADY_CONTACTED': 'contacted',
  'IN_PIPELINE': 'qualified',
  'NOT_ATTENDED': 'lost',
  'CALL_AGAIN': 'pending',
  'LATER': 'pending',
  'ATTENDED': 'contacted',
  'DO_NOT_PICKUP': 'lost',
  'PROMISED_TO_PAY': 'qualified',
  'CLOSED': 'qualified'
};

interface EditLeadModalProps {
  lead: LeadCardType | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateLead: (leadId: string, updatedData: Partial<Lead>) => Promise<void>;
  userRole?: 'admin' | 'team_lead' | 'employee';
  isSubmitting?: boolean;
}

const EditLeadModal = ({
  lead,
  isOpen,
  onClose,
  onUpdateLead,
  userRole = 'employee',
  isSubmitting = false
}: EditLeadModalProps) => {
  const { user } = useUser();
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    company: "",
    source: "Website Form",
    status: "new" as LeadStatus,
    notes: "",
    owner: ""
  });

  const [isSubmittingState, setIsSubmittingState] = useState(false);

  // Populate form when lead changes
  useEffect(() => {
    if (lead) {
      // Split name into firstName and lastName
      const nameParts = (lead.name || "").split(" ");
      const firstName = nameParts[0] || "";
      const lastName = nameParts.slice(1).join(" ") || "";
      
      setFormData({
        firstName,
        lastName,
        email: lead.email || "",
        phone: lead.phone || "",
        company: lead.company || "",
        source: lead.source || "Website Form",
        status: reverseStatusMapping[lead.status as PrismaLeadStatus] || "new",
        notes: lead.notes || "",
        owner: typeof lead.owner === 'string' ? lead.owner : lead.owner?.username || ""
      });
    }
  }, [lead]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingState(true);

    try {
      const updatedData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        company: formData.company,
        source: formData.source,
        status: statusMapping[formData.status],
        notes: formData.notes,
        updatedAt: new Date().toISOString()
      };

      // Call the API to update the lead
      const updatedLead = await updateLead(lead!.id, updatedData, user?.id);

      // Call the parent handler
      await onUpdateLead(lead!.id, updatedData);

      toast({
        title: "Lead Updated",
        description: `${formData.firstName} ${formData.lastName} has been updated successfully`,
      });

      onClose();
    } catch (error) {
      console.error('Error updating lead:', error);
      toast({
        title: "Error",
        description: "Failed to update lead. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingState(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const sources = [
    "Website Form",
    "Cold Call",
    "Email Campaign",
    "Social Media",
    "Referral",
    "Trade Show",
    "LinkedIn",
    "Google Ads",
    "Other"
  ];

  if (!lead) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] bg-card">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold flex items-center">
            <Edit className="h-5 w-5 mr-2 text-primary" />
            Edit Lead
          </DialogTitle>
          <DialogDescription>
            Update the lead information below.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Personal Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-foreground">Contact Information</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name *</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="firstName"
                    value={formData.firstName}
                    onChange={(e) => handleChange('firstName', e.target.value)}
                    placeholder="John"
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name *</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="lastName"
                    value={formData.lastName}
                    onChange={(e) => handleChange('lastName', e.target.value)}
                    placeholder="Doe"
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address *</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    placeholder="john@company.com"
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    placeholder="+1 (555) 123-4567"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="company">Company *</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="company"
                    value={formData.company}
                    onChange={(e) => handleChange('company', e.target.value)}
                    placeholder="Acme Corporation"
                    className="pl-10"
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Lead Details */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-foreground">Lead Details</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="source">Source</Label>
                <Select value={formData.source} onValueChange={(value) => handleChange('source', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {sources.map((source) => (
                      <SelectItem key={source} value={source}>
                        {source}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select value={formData.status} onValueChange={(value: LeadStatus) => handleChange('status', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">New</SelectItem>
                    <SelectItem value="contacted">Contacted</SelectItem>
                    <SelectItem value="qualified">Qualified</SelectItem>
                    <SelectItem value="lost">Lost</SelectItem>
                    <SelectItem value="pending">Pending Approval</SelectItem>
                  </SelectContent>
                </Select>
              </div>

            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => handleChange('notes', e.target.value)}
                placeholder="Additional information about this lead..."
                rows={3}
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-3 pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmittingState}
              className="gradient-primary text-white"
            >
              {isSubmittingState ? "Updating..." : "Update Lead"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditLeadModal;
