import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TeamMember } from "./AssignLeadModal";
import {
  Building2,
  User,
  Mail,
  Phone,
  AlertCircle,
  Crown,
  Users,
} from "lucide-react";
import { useUser } from "@/contexts/UserContext";
import { createLead } from "@/services/leadsService";
import { toast } from "@/hooks/use-toast";

// Prisma-based Lead interface matching the actual schema
export interface PrismaLead {
  id?: string;

  // New schema fields
  leadId?: string;
  date?: string;
  leadType?: string;
  customerName?: string;
  contactNumber?: string;
  alternativeNo?: string;
  emailId?: string;
  education?: string;
  passOutYear?: string;
  productOfInterest?: string;
  followUpDate?: string;
  currentStatus?: PrismaLeadStatus;
  remarks?: string;
  leadModifiedBy?: string;

  // Legacy fields for backward compatibility
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  company?: string;
  source?: string;
  status?: PrismaLeadStatus;

  // User relationships
  createdById?: string;
  isApproved?: boolean;
  accessibleByIds?: string[]; // For the accessibleBy relation
}

// Prisma LeadStatus enum from schema
export enum PrismaLeadStatus {
  FRESH_LEAD = "FRESH_LEAD",
  CALL_AGAIN = "CALL_AGAIN",
  LATER = "LATER",
  NOT_ATTENDED = "NOT_ATTENDED",
  ALREADY_CONTACTED = "ALREADY_CONTACTED",
  ATTENDED = "ATTENDED",
  IN_PIPELINE = "IN_PIPELINE",
  DO_NOT_PICKUP = "DO_NOT_PICKUP",
  PROMISED_TO_PAY = "PROMISED_TO_PAY",
  CLOSED = "CLOSED",
  NEW = "NEW",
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
  isSubmitting = false,
}: AdminCreateLeadModalProps) => {
  const { user } = useUser();
  const [formData, setFormData] = useState({
    // Lead ID and Lead Modified section
    leadId: "",
    date: new Date().toISOString().split("T")[0], // Today's date in YYYY-MM-DD format
    leadType: "DIRECT_LEAD",

    // LEAD SQUARE section
    customerName: "",
    contactNumber: "",
    alternativeNo: "",
    emailId: "",
    education: "",
    passOutYear: "",

    // BRAND section
    productOfInterest: "",

    // STATUS section
    followUpDate: "",
    currentStatus: "FRESH_LEAD" as const,
    remarks: "",

    // Admin-specific fields
    isApproved: true, // Admin creates pre-approved leads
    accessibleByIds: [] as string[], // Team members who can access this lead
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isValidating, setIsValidating] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Lead ID validation
    if (!formData.leadId.trim()) {
      newErrors.leadId = "Lead ID is required";
    }

    // Date validation
    if (!formData.date.trim()) {
      newErrors.date = "Date is required";
    }

    // Lead Type validation
    if (!formData.leadType.trim()) {
      newErrors.leadType = "Lead Type is required";
    }

    // Customer Name validation
    if (!formData.customerName.trim()) {
      newErrors.customerName = "Customer Name is required";
    }

    // Contact Number validation
    if (!formData.contactNumber.trim()) {
      newErrors.contactNumber = "Contact Number is required";
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.emailId.trim()) {
      newErrors.emailId = "Email ID is required";
    } else if (!emailRegex.test(formData.emailId)) {
      newErrors.emailId = "Please enter a valid email address";
    }

    // Product of Interest validation
    if (!formData.productOfInterest.trim()) {
      newErrors.productOfInterest = "Product of Interest is required";
    }

    // Current Status validation
    if (!formData.currentStatus.trim()) {
      newErrors.currentStatus = "Current Status is required";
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
      // Create lead object with new schema fields
      const newLead: Partial<PrismaLead> = {
        // New schema fields
        leadId: formData.leadId,
        date: formData.date,
        leadType: formData.leadType,
        customerName: formData.customerName,
        contactNumber: formData.contactNumber,
        alternativeNo: formData.alternativeNo,
        emailId: formData.emailId,
        education: formData.education,
        passOutYear: formData.passOutYear,
        productOfInterest: formData.productOfInterest,
        followUpDate: formData.followUpDate,
        currentStatus: formData.currentStatus as PrismaLeadStatus,
        remarks: formData.remarks,
        leadModifiedBy: user?.id, // Set the current user as the modifier

        // Legacy fields for backward compatibility (auto-mapped from new fields)
        firstName: formData.customerName?.split(" ")[0] || "",
        lastName: formData.customerName?.split(" ").slice(1).join(" ") || "",
        email: formData.emailId,
        phone: formData.contactNumber,
        company: "", // Not collected in form, can be added later
        source: formData.leadType,
        // status: formData.currentStatus,

        // User relationships
        createdById: user?.id,
        isApproved: formData.isApproved,
        accessibleByIds: formData.accessibleByIds,
      };

      // Call the API to create the lead (preserving existing route method)
      const createdLead = await createLead(newLead);

      // Call the parent handler
      await onCreateLead(createdLead as any);

      toast({
        title: "Lead Created",
        description: `${
          (createdLead as any).customerName || (createdLead as any).name
        } has been created successfully`,
      });

      // Reset form
      setFormData({
        leadId: "",
        date: new Date().toISOString().split("T")[0],
        leadType: "DIRECT_LEAD",
        customerName: "",
        contactNumber: "",
        alternativeNo: "",
        emailId: "",
        education: "",
        passOutYear: "",
        productOfInterest: "",
        followUpDate: "",
        currentStatus: "FRESH_LEAD" as const,
        remarks: "",
        isApproved: true,
        accessibleByIds: [],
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

  const handleInputChange = (
    field: string,
    value: string | boolean | string[]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleTeamMemberSelection = (memberId: string, isSelected: boolean) => {
    if (isSelected) {
      setFormData((prev) => ({
        ...prev,
        accessibleByIds: [...prev.accessibleByIds, memberId],
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        accessibleByIds: prev.accessibleByIds.filter((id) => id !== memberId),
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
            Create a new lead with admin privileges. All fields are required
            unless marked as optional.
          </DialogDescription>
        </DialogHeader>

        <Alert className="bg-blue/10 border-blue/20 mb-4">
          <Crown className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-700">
            <strong>Admin Privileges:</strong> This lead will be automatically
            approved and can be assigned to team members during creation.
          </AlertDescription>
        </Alert>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Lead ID and Lead Modified Section */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium text-foreground">
              Lead ID & Lead Modified
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="leadId" className="text-sm">
                  Lead ID *
                </Label>
                <Input
                  id="leadId"
                  value={formData.leadId}
                  onChange={(e) => handleInputChange("leadId", e.target.value)}
                  placeholder="Workshop_27/07"
                  className={`h-9 ${errors.leadId ? "border-red-500" : ""}`}
                  required
                />
                {errors.leadId && (
                  <p className="text-sm text-red-500">{errors.leadId}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="date" className="text-sm">
                  Date *
                </Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => handleInputChange("date", e.target.value)}
                  className={`h-9 ${errors.date ? "border-red-500" : ""}`}
                  required
                />
                {errors.date && (
                  <p className="text-sm text-red-500">{errors.date}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="leadType" className="text-sm">
                  Lead Type *
                </Label>
                <Select
                  value={formData.leadType}
                  onValueChange={(value) =>
                    handleInputChange("leadType", value)
                  }
                >
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DIRECT_LEAD">Direct Lead</SelectItem>
                    <SelectItem value="B2C_STUDENT">B2C - Student</SelectItem>
                    <SelectItem value="REFERRAL_LEAD">Referral</SelectItem>
                    <SelectItem value="WEBSITE_LEAD">Website</SelectItem>
                    <SelectItem value="SOCIAL_MEDIA_LEAD">
                      Social Media
                    </SelectItem>
                    <SelectItem value="COLD_CALL">Cold Call</SelectItem>
                  </SelectContent>
                </Select>
                {errors.leadType && (
                  <p className="text-sm text-red-500">{errors.leadType}</p>
                )}
              </div>
            </div>
          </div>

          {/* LEAD SQUARE Section */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium text-foreground">LEAD SQUARE</h3>

            {/* First Row: Customer Name, Contact Number, Alternative No */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="customerName" className="text-sm">
                  Customer Name *
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="customerName"
                    value={formData.customerName}
                    onChange={(e) =>
                      handleInputChange("customerName", e.target.value)
                    }
                    placeholder="Kran Kumar"
                    className={`pl-10 h-9 ${
                      errors.customerName ? "border-red-500" : ""
                    }`}
                    required
                  />
                </div>
                {errors.customerName && (
                  <p className="text-sm text-red-500">{errors.customerName}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="contactNumber" className="text-sm">
                  Contact Number *
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="contactNumber"
                    value={formData.contactNumber}
                    onChange={(e) =>
                      handleInputChange("contactNumber", e.target.value)
                    }
                    placeholder="6291491726"
                    className={`pl-10 h-9 ${
                      errors.contactNumber ? "border-red-500" : ""
                    }`}
                    required
                  />
                </div>
                {errors.contactNumber && (
                  <p className="text-sm text-red-500">{errors.contactNumber}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="alternativeNo" className="text-sm">
                  Alternative No.
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="alternativeNo"
                    value={formData.alternativeNo}
                    onChange={(e) =>
                      handleInputChange("alternativeNo", e.target.value)
                    }
                    placeholder="6291491726"
                    className="pl-10 h-9"
                  />
                </div>
              </div>
            </div>

            {/* Second Row: Email ID, Education, Pass Out Year */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="emailId" className="text-sm">
                  Email ID *
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="emailId"
                    type="email"
                    value={formData.emailId}
                    onChange={(e) =>
                      handleInputChange("emailId", e.target.value)
                    }
                    placeholder="krankumar123@gmail.com"
                    className={`pl-10 h-9 ${
                      errors.emailId ? "border-red-500" : ""
                    }`}
                    required
                  />
                </div>
                {errors.emailId && (
                  <p className="text-sm text-red-500">{errors.emailId}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="education" className="text-sm">
                  Education
                </Label>
                <Input
                  id="education"
                  value={formData.education}
                  onChange={(e) =>
                    handleInputChange("education", e.target.value)
                  }
                  placeholder="Bachelor's Degree"
                  className="h-9"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="passOutYear" className="text-sm">
                  Pass Out Year
                </Label>
                <Input
                  id="passOutYear"
                  value={formData.passOutYear}
                  onChange={(e) =>
                    handleInputChange("passOutYear", e.target.value)
                  }
                  placeholder="2023"
                  className="h-9"
                />
              </div>
            </div>
          </div>

          {/* BRAND & STATUS Section - Combined for compactness */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium text-foreground">
              BRAND & STATUS
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="productOfInterest" className="text-sm">
                  Product of Interest *
                </Label>
                <Select
                  value={formData.productOfInterest}
                  onValueChange={(value) =>
                    handleInputChange("productOfInterest", value)
                  }
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Launchpad">Launchpad</SelectItem>
                    <SelectItem value="Data Science">Data Science</SelectItem>
                    <SelectItem value="Web Development">
                      Web Development
                    </SelectItem>
                    <SelectItem value="Mobile Development">
                      Mobile Development
                    </SelectItem>
                    <SelectItem value="AI/ML">AI/ML</SelectItem>
                    <SelectItem value="Cloud Computing">
                      Cloud Computing
                    </SelectItem>
                    <SelectItem value="Cybersecurity">Cybersecurity</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
                {errors.productOfInterest && (
                  <p className="text-sm text-red-500">
                    {errors.productOfInterest}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="currentStatus" className="text-sm">
                  Current Status *
                </Label>
                <Select
                  value={formData.currentStatus}
                  onValueChange={(value) =>
                    handleInputChange("currentStatus", value)
                  }
                >
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FRESH_LEAD">Fresh Lead</SelectItem>
                    <SelectItem value="NEW">New</SelectItem>
                    <SelectItem value="CALL_AGAIN">Call Again</SelectItem>
                    <SelectItem value="LATER">Later</SelectItem>
                    <SelectItem value="NOT_ATTENDED">Not Attended</SelectItem>
                    <SelectItem value="ALREADY_CONTACTED">
                      Already Contacted
                    </SelectItem>
                    <SelectItem value="ATTENDED">Attended</SelectItem>
                    <SelectItem value="IN_PIPELINE">In Pipeline</SelectItem>
                    <SelectItem value="DO_NOT_PICKUP">Do Not Pickup</SelectItem>
                    <SelectItem value="PROMISED_TO_PAY">
                      Promised to Pay
                    </SelectItem>
                    <SelectItem value="CLOSED">Closed</SelectItem>
                  </SelectContent>
                </Select>
                {errors.currentStatus && (
                  <p className="text-sm text-red-500">{errors.currentStatus}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="followUpDate" className="text-sm">
                  Follow-up Date
                </Label>
                <Input
                  id="followUpDate"
                  type="date"
                  value={formData.followUpDate}
                  onChange={(e) =>
                    handleInputChange("followUpDate", e.target.value)
                  }
                  className="h-9"
                />
              </div>
            </div>

            {/* Remarks row */}
            <div className="space-y-1">
              <Label htmlFor="remarks" className="text-sm">
                Remarks
              </Label>
              <Textarea
                id="remarks"
                value={formData.remarks}
                onChange={(e) => handleInputChange("remarks", e.target.value)}
                placeholder="Additional notes about this lead..."
                rows={2}
                className="resize-none"
              />
            </div>
          </div>

          {/* Admin-specific Approval Status */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium text-foreground">
              ADMIN SETTINGS
            </h3>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Approval Status</Label>
              <Select
                value={formData.isApproved ? "approved" : "pending"}
                onValueChange={(value) =>
                  handleInputChange("isApproved", value === "approved")
                }
              >
                <SelectTrigger className="h-9">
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
          </div>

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
                          onChange={(e) =>
                            handleTeamMemberSelection(
                              member.id,
                              e.target.checked
                            )
                          }
                          className="rounded"
                        />
                        <label
                          htmlFor={`member-${member.id}`}
                          className="flex-1 cursor-pointer"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium">{member.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {member.email}
                              </p>
                            </div>
                            <span className="text-xs bg-muted px-2 py-1 rounded capitalize">
                              {member.role.replace("_", " ")}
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
          <div className="flex justify-end space-x-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting || isValidating}
              className="h-9"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || isValidating}
              className="gradient-primary text-white h-9"
            >
              {isSubmitting || isValidating ? "Creating..." : "Create Lead"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AdminCreateLeadModal;
