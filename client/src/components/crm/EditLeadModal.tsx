import { useState, useEffect } from "react";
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
import { Lead } from "@/services/leadsService";
import { Edit, Building2, User, Mail, Phone, AlertCircle } from "lucide-react";
import { LeadStatus, PrismaLeadStatus } from "./StatusBadge";
import { useUser } from "@/contexts/UserContext";
import { updateLead } from "@/services/leadsService";
import { toast } from "@/hooks/use-toast";

// Mapping between frontend LeadStatus and PrismaLeadStatus
const statusMapping: Record<LeadStatus, PrismaLeadStatus> = {
  new: "NEW",
  contacted: "ALREADY_CONTACTED",
  qualified: "IN_PIPELINE",
  lost: "NOT_ATTENDED",
  pending: "CALL_AGAIN",
};

const reverseStatusMapping: Record<PrismaLeadStatus, LeadStatus> = {
  NEW: "new",
  ALREADY_CONTACTED: "contacted",
  IN_PIPELINE: "qualified",
  NOT_ATTENDED: "lost",
  CALL_AGAIN: "pending",
  LATER: "pending",
  ATTENDED: "contacted",
  DO_NOT_PICKUP: "lost",
  PROMISED_TO_PAY: "qualified",
  CLOSED: "qualified",
  FRESH_LEAD: "new", // Map FRESH_LEAD to 'new' for backward compatibility
  NOT_INTERESTED: "lost", // Map NOT_INTERESTED to 'lost' for backward compatibility
};

interface EditLeadModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateLead: (leadId: string, updatedData: Partial<Lead>) => Promise<void>;
  userRole?: "admin" | "team_lead" | "employee";
  isSubmitting?: boolean;
}

const EditLeadModal = ({
  lead,
  isOpen,
  onClose,
  onUpdateLead,
  userRole = "employee",
  isSubmitting = false,
}: EditLeadModalProps) => {
  const { user } = useUser();
  const [formData, setFormData] = useState({
    // Lead ID and Lead Modified section
    // leadId: "",
    date: new Date().toISOString().split("T")[0],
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

    // Legacy fields for backward compatibility
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    company: "",
    source: "Website Form",
    status: "new" as LeadStatus,
    notes: "",
    owner: "",
  });

  const [isSubmittingState, setIsSubmittingState] = useState(false);

  // Populate form when lead changes
  useEffect(() => {
    if (lead) {
      // Split name into firstName and lastName for legacy compatibility
      const nameParts = (lead.customerName || (lead as any).name || "").split(
        " "
      );
      const firstName = nameParts[0] || "";
      const lastName = nameParts.slice(1).join(" ") || "";

      setFormData({
        // New schema fields
        // leadId: lead.leadId || "",
        date: lead.date
          ? new Date(lead.date).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0],
        leadType: lead.leadType || "DIRECT_LEAD",
        customerName: lead.customerName || (lead as any).name || "",
        contactNumber: lead.contactNumber || "",
        alternativeNo: lead.alternativeNo || "",
        emailId: lead.emailId || "",
        education: lead.education || "",
        passOutYear: lead.passOutYear || "",
        productOfInterest: lead.productOfInterest || "",
        followUpDate: lead.followUpDate
          ? new Date(lead.followUpDate).toISOString().split("T")[0]
          : "",
        currentStatus: (lead.currentStatus as any) || (lead.status as any) || "FRESH_LEAD",
        remarks: lead.remarks || "",

        // Legacy fields for backward compatibility
        firstName,
        lastName,
        email: lead.emailId  || "",
        phone: lead.contactNumber || (lead as any).phone || "",
        company: (lead as any).company || "",
        source: (lead as any).source || "Website Form",
        status:
          reverseStatusMapping[(lead as any).status as PrismaLeadStatus] ||
          "new",
        notes: (lead as any).notes || "",
        owner:
          typeof lead.owner === "string"
            ? lead.owner
            : (lead.owner as any)?.username || "",
      });
    }
  }, [lead]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingState(true);

    try {
      const updatedData = {
        // New schema fields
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
        currentStatus: formData.currentStatus,
        remarks: formData.remarks,

        // Legacy fields for backward compatibility
        firstName: formData.firstName,
        lastName: formData.lastName,
        name: formData.customerName, // Ensure legacy name field is updated with customerName
        email: formData.email,
        phone: formData.phone,
        company: formData.company,
        source: formData.source,
        status: formData.currentStatus, // Use currentStatus directly since it's already in the correct format
        notes: formData.notes,
      };

      console.log('EditLeadModal - Updating lead:', {
        leadId: lead!.id,
        updatedData,
        userId: user?.id,
        customerNameChange: {
          old: lead?.customerName || (lead as any)?.name,
          new: formData.customerName
        }
      });

      // Call the API to update the lead
      const updatedLead = await updateLead(lead!.id, updatedData, user?.id);
      console.log('EditLeadModal - API response:', updatedLead);

      // Call the parent handler to update the UI state
      await onUpdateLead(lead!.id, updatedData);

      toast({
        title: "Lead Updated",
        description: `${formData.customerName} has been updated successfully`,
      });

      onClose();
    } catch (error) {
      console.error("Error updating lead:", error);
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
    setFormData((prev) => {
      const newData = { ...prev, [field]: value };
      
      // If customerName is being updated, also update firstName and lastName
      if (field === "customerName") {
        const nameParts = value.split(" ");
        newData.firstName = nameParts[0] || "";
        newData.lastName = nameParts.slice(1).join(" ") || "";
      }
      
      return newData;
    });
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
    "Other",
  ];

  if (!lead) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto bg-card">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold flex items-center">
            <Edit className="h-5 w-5 mr-2 text-primary" />
            Edit Lead
          </DialogTitle>
          <DialogDescription>
            Update the lead information below.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* LEAD SQUARE Section - Compact Layout */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium text-foreground">LEAD SQUARE</h3>

            {/* First Row: Date, Lead Type, Customer Name */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="date" className="text-sm">
                  Date *
                </Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => handleChange("date", e.target.value)}
                  className="h-9"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="leadType" className="text-sm">
                  Lead Type *
                </Label>
                <Select
                  value={formData.leadType}
                  onValueChange={(value) => handleChange("leadType", value)}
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
              </div>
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
                      handleChange("customerName", e.target.value)
                    }
                    placeholder="Kran Kumar"
                    className="pl-10 h-9"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Second Row: Contact Numbers and Email */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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
                      handleChange("contactNumber", e.target.value)
                    }
                    placeholder="6291491726"
                    className="pl-10 h-9"
                    required
                  />
                </div>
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
                      handleChange("alternativeNo", e.target.value)
                    }
                    placeholder="6291491726"
                    className="pl-10 h-9"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="emailId" className="text-sm">
                  Email ID (Optional)
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="emailId"
                    type="email"
                    value={formData.emailId}
                    onChange={(e) => handleChange("emailId", e.target.value)}
                    placeholder="krankumar123@gmail.com"
                    className="pl-10 h-9"
                  />
                </div>
              </div>
            </div>

            {/* Third Row: Education and Pass Out Year */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="education" className="text-sm">
                  Education
                </Label>
                <Input
                  id="education"
                  value={formData.education}
                  onChange={(e) => handleChange("education", e.target.value)}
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
                  onChange={(e) => handleChange("passOutYear", e.target.value)}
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
                    handleChange("productOfInterest", value)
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
              </div>
              <div className="space-y-1">
                <Label htmlFor="currentStatus" className="text-sm">
                  Current Status *
                </Label>
                <Select
                  value={formData.currentStatus}
                  onValueChange={(value) =>
                    handleChange("currentStatus", value)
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
                    <SelectItem value="NOT_INTERESTED">Not Interested</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="followUpDate" className="text-sm">
                  Follow-up Date
                </Label>
                <Input
                  id="followUpDate"
                  type="date"
                  value={formData.followUpDate}
                  onChange={(e) => handleChange("followUpDate", e.target.value)}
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
                onChange={(e) => handleChange("remarks", e.target.value)}
                placeholder="Additional notes about this lead..."
                rows={2}
                className="resize-none"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-9"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmittingState}
              className="gradient-primary text-white h-9"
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
