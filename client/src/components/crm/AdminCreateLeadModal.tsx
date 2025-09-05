import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TeamMember } from "./AssignLeadModal";
import { 
  Plus, 
  Building2, 
  User, 
  Mail, 
  Phone, 
  AlertCircle,
  Crown,
  X,
  Tag,
  Users,
  Save
} from "lucide-react";
import { useUser } from "@/contexts/UserContext";
import { createLead } from "@/services/leadsService";
import { toast } from "@/hooks/use-toast";

// Prisma-based Lead interface matching the actual schema
export interface PrismaLead {
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  source: string;
  status: PrismaLeadStatus;
  createdById?: string;
  isApproved?: boolean;
  accessibleByIds?: string[]; // For the accessibleBy relation
}

// Prisma LeadStatus enum from schema
export enum PrismaLeadStatus {
  CALL_AGAIN = "CALL_AGAIN",
  LATER = "LATER", 
  NOT_ATTENDED = "NOT_ATTENDED",
  ALREADY_CONTACTED = "ALREADY_CONTACTED",
  ATTENDED = "ATTENDED",
  IN_PIPELINE = "IN_PIPELINE",
  DO_NOT_PICKUP = "DO_NOT_PICKUP",
  PROMISED_TO_PAY = "PROMISED_TO_PAY",
  CLOSED = "CLOSED",
  NEW = "NEW"
}

interface AdminCreateLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateLead: (leadData: PrismaLead) => Promise<void>;
  teamMembers?: TeamMember[];
  isSubmitting?: boolean;
}

const AdminCreateLeadModal = ({ 
  isOpen, 
  onClose, 
  onCreateLead,
  teamMembers = [],
  isSubmitting = false 
}: AdminCreateLeadModalProps) => {
  const { user } = useUser();
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    company: "",
    source: "Website Form",
    status: PrismaLeadStatus.NEW,
    isApproved: true, // Admin creates pre-approved leads
    accessibleByIds: [] as string[] // Team members who can access this lead
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isValidating, setIsValidating] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // First name validation
    if (!formData.firstName.trim()) {
      newErrors.firstName = "First name is required";
    }

    // Last name validation
    if (!formData.lastName.trim()) {
      newErrors.lastName = "Last name is required";
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    // Company validation
    if (!formData.company.trim()) {
      newErrors.company = "Company is required";
    }

    // Phone validation (optional but if provided should be valid)
    if (formData.phone && formData.phone.length < 10) {
      newErrors.phone = "Please enter a valid phone number";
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
      const leadData: PrismaLead = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.toLowerCase().trim(),
        phone: formData.phone.trim(),
        company: formData.company.trim(),
        source: formData.source,
        status: formData.status,
        createdById: user?.id, // Use user context
        isApproved: formData.isApproved,
        accessibleByIds: formData.accessibleByIds
      };
      
      // Call the API to create the lead
      const createdLead = await createLead(leadData);
      
      // Call the parent handler
      await onCreateLead(leadData);
      
      toast({
        title: "Lead Created",
        description: `${createdLead.name} has been created successfully`,
      });
      
      // Reset form
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        company: "",
        source: "Website Form",
        status: PrismaLeadStatus.NEW,
        isApproved: true,
        accessibleByIds: []
      });
      setErrors({});
      onClose();
    } catch (error) {
      console.error("Error creating lead:", error);
      toast({
        title: "Error",
        description: "Failed to create lead. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsValidating(false);
    }
  };

  const handleInputChange = (field: string, value: string | boolean | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }));
    }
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
    "Partner Referral",
    "Direct Mail",
    "Webinar",
    "Content Marketing",
    "Walk-in",
    "Other"
  ];

  const getStatusDisplayName = (status: PrismaLeadStatus): string => {
    const statusNames = {
      [PrismaLeadStatus.NEW]: "New Lead",
      [PrismaLeadStatus.CALL_AGAIN]: "Call Again",
      [PrismaLeadStatus.LATER]: "Follow Up Later",
      [PrismaLeadStatus.NOT_ATTENDED]: "Not Attended",
      [PrismaLeadStatus.ALREADY_CONTACTED]: "Already Contacted",
      [PrismaLeadStatus.ATTENDED]: "Attended",
      [PrismaLeadStatus.IN_PIPELINE]: "In Pipeline",
      [PrismaLeadStatus.DO_NOT_PICKUP]: "Do Not Pickup",
      [PrismaLeadStatus.PROMISED_TO_PAY]: "Promised to Pay",
      [PrismaLeadStatus.CLOSED]: "Closed"
    };
    return statusNames[status];
  };

  const handleTeamMemberSelection = (memberId: string, isSelected: boolean) => {
    if (isSelected) {
      setFormData(prev => ({
        ...prev,
        accessibleByIds: [...prev.accessibleByIds, memberId]
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        accessibleByIds: prev.accessibleByIds.filter(id => id !== memberId)
      }));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[700px] bg-card max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center">
            <Crown className="h-6 w-6 mr-2 text-yellow-500" />
            Admin: Create New Lead
          </DialogTitle>
          <DialogDescription>
            Create a new lead with admin privileges. All fields are required unless marked as optional.
          </DialogDescription>
        </DialogHeader>

        <Alert className="bg-blue/10 border-blue/20 mb-4">
          <Crown className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-700">
            <strong>Admin Privileges:</strong> This lead will be automatically approved and can be assigned to team members during creation.
          </AlertDescription>
        </Alert>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="h-5 w-5 mr-2 text-primary" />
                Contact Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName" className="text-sm font-medium">
                    First Name <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="firstName"
                      value={formData.firstName}
                      onChange={(e) => handleInputChange('firstName', e.target.value)}
                      placeholder="John"
                      className={`pl-10 ${errors.firstName ? 'border-red-500' : ''}`}
                    />
                  </div>
                  {errors.firstName && (
                    <p className="text-sm text-red-500">{errors.firstName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lastName" className="text-sm font-medium">
                    Last Name <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="lastName"
                      value={formData.lastName}
                      onChange={(e) => handleInputChange('lastName', e.target.value)}
                      placeholder="Doe"
                      className={`pl-10 ${errors.lastName ? 'border-red-500' : ''}`}
                    />
                  </div>
                  {errors.lastName && (
                    <p className="text-sm text-red-500">{errors.lastName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">
                    Email Address <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      placeholder="john.doe@company.com"
                      className={`pl-10 ${errors.email ? 'border-red-500' : ''}`}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-sm text-red-500">{errors.email}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm font-medium">
                    Phone Number <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      placeholder="+1 (555) 123-4567"
                      className={`pl-10 ${errors.phone ? 'border-red-500' : ''}`}
                    />
                  </div>
                  {errors.phone && (
                    <p className="text-sm text-red-500">{errors.phone}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="company" className="text-sm font-medium">
                  Company <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="company"
                    value={formData.company}
                    onChange={(e) => handleInputChange('company', e.target.value)}
                    placeholder="Acme Corporation"
                    className={`pl-10 ${errors.company ? 'border-red-500' : ''}`}
                  />
                </div>
                {errors.company && (
                  <p className="text-sm text-red-500">{errors.company}</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Lead Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Tag className="h-5 w-5 mr-2 text-primary" />
                Lead Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="source" className="text-sm font-medium">
                    Lead Source <span className="text-red-500">*</span>
                  </Label>
                  <Select value={formData.source} onValueChange={(value) => handleInputChange('source', value)}>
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
                  <Label htmlFor="status" className="text-sm font-medium">
                    Initial Status
                  </Label>
                  <Select 
                    value={formData.status} 
                    onValueChange={(value: PrismaLeadStatus) => handleInputChange('status', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.values(PrismaLeadStatus).map((status) => (
                        <SelectItem key={status} value={status}>
                          {getStatusDisplayName(status)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Approval Status */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Approval Status</Label>
                <Select 
                  value={formData.isApproved ? "approved" : "pending"}
                  onValueChange={(value) => handleInputChange('isApproved', value === "approved")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="approved">
                      <div className="flex items-center">
                        <div className="w-2 h-2 rounded-full bg-green-500 mr-2"></div>
                        Approved (Immediate Access)
                      </div>
                    </SelectItem>
                    <SelectItem value="pending">
                      <div className="flex items-center">
                        <div className="w-2 h-2 rounded-full bg-yellow-500 mr-2"></div>
                        Pending Approval
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Team Access */}
          {teamMembers.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="h-5 w-5 mr-2 text-primary" />
                  Team Access (Optional)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Select team members who should have access to this lead:
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {teamMembers.map((member) => (
                      <div 
                        key={member.id} 
                        className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-muted/30"
                      >
                        <input
                          type="checkbox"
                          id={`member-${member.id}`}
                          checked={formData.accessibleByIds.includes(member.id)}
                          onChange={(e) => handleTeamMemberSelection(member.id, e.target.checked)}
                          className="rounded"
                        />
                        <label htmlFor={`member-${member.id}`} className="flex-1 cursor-pointer">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium">{member.name}</p>
                              <p className="text-xs text-muted-foreground">{member.email}</p>
                            </div>
                            <span className="text-xs bg-muted px-2 py-1 rounded capitalize">
                              {member.role.replace('_', ' ')}
                            </span>
                          </div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Form Actions */}
          <div className="flex justify-end space-x-3 pt-6 border-t">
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
              disabled={isSubmitting || isValidating}
              className="gradient-primary text-white min-w-[140px]"
            >
              {isSubmitting || isValidating ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Creating...
                </div>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Create Lead
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AdminCreateLeadModal;
