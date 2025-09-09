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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Lead } from "@/services/leadsService";
import {
  Plus,
  Building2,
  User,
  Mail,
  Phone,
  DollarSign,
  AlertCircle,
} from "lucide-react";
import { useUser } from "@/contexts/UserContext";
import { createLead } from "@/services/leadsService";
import { toast } from "@/hooks/use-toast";

interface CreateLeadModalProps {
  onCreateLead: (lead: Partial<Lead>) => void;
  userRole: "admin" | "team_lead" | "employee";
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

const CreateLeadModal = ({
  onCreateLead,
  userRole,
  isOpen,
  onOpenChange,
  trigger,
}: CreateLeadModalProps) => {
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
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Create lead object with new schema fields
      const newLead: Partial<Lead> = {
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
        currentStatus: formData.currentStatus,
        remarks: formData.remarks,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        owner: (user?.name || "") as string,
      };

      // Call the API to create the lead
      const createdLead = await createLead({
        ...newLead,
        createdById: user?.id, // Add the user ID for backend tracking
      });

      // Call the parent handler with the created lead
      onCreateLead(createdLead);

      const showApprovalNotice = userRole === "employee" || userRole === "team_lead";
      toast({
        title: "Lead Sent For Approval",
        description: `${
          (createdLead as Lead & { name?: string }).customerName || (createdLead as Lead & { name?: string }).name
        } has been ${
          showApprovalNotice ? "submitted for admin approval" : "added to your leads"
        }`,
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
      });

      onOpenChange?.(false);
    } catch (error) {
      console.error("Error creating lead:", error);
      toast({
        title: "Error",
        description: "Failed to create lead. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const DialogContent_component = (
    <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto bg-card">
      <DialogHeader>
        <DialogTitle className="text-xl font-semibold flex items-center">
          <Building2 className="h-5 w-5 mr-2 text-primary" />
          Create New Lead
        </DialogTitle>
        <DialogDescription>
          Add a new lead to your CRM.{" "}
          {userRole === "employee" &&
            "This lead will require admin approval before becoming active."}
        </DialogDescription>
      </DialogHeader>

      {userRole === "employee" && (
        <Alert className="bg-warning/10 border-warning/20">
          <AlertCircle className="h-4 w-4 text-warning" />
          <AlertDescription className="text-black">
            <strong>Employee Notice:</strong> This lead will be marked as
            "Pending Approval" and will need to be approved by an administrator
            before it becomes active.
          </AlertDescription>
        </Alert>
      )}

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
                onChange={(e) => handleChange("leadId", e.target.value)}
                placeholder="Workshop_27/07"
                className="h-9"
                required
              />
            </div>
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
                  onChange={(e) => handleChange("customerName", e.target.value)}
                  placeholder="Kran Kumar"
                  className="pl-10 h-9"
                  required
                />
              </div>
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
                  onChange={(e) => handleChange("emailId", e.target.value)}
                  placeholder="krankumar123@gmail.com"
                  className="pl-10 h-9"
                  required
                />
              </div>
            </div>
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
                onValueChange={(value) => handleChange("currentStatus", value)}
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
            onClick={() => onOpenChange?.(false)}
            className="h-9"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="gradient-primary text-white h-9"
          >
            {isSubmitting ? "Creating..." : "Create Lead"}
          </Button>
        </div>
      </form>
    </DialogContent>
  );

  if (trigger) {
    return (
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        {DialogContent_component}
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      {DialogContent_component}
    </Dialog>
  );
};

export default CreateLeadModal;
