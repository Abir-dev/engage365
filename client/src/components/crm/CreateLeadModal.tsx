import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Lead } from "./LeadCard";
import { Plus, Building2, User, Mail, Phone, DollarSign, AlertCircle } from "lucide-react";
import { useUser } from "@/contexts/UserContext";
import { createLead } from "@/services/leadsService";
import { toast } from "@/hooks/use-toast";

interface CreateLeadModalProps {
  onCreateLead: (lead: Partial<Lead>) => void;
  userRole: 'admin' | 'team_lead' | 'employee';
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

const CreateLeadModal = ({ 
  onCreateLead, 
  userRole, 
  isOpen, 
  onOpenChange,
  trigger 
}: CreateLeadModalProps) => {
  const { user } = useUser();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    source: "Website Form",
    value: "",
    priority: "medium" as 'low' | 'medium' | 'high',
    notes: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Create lead object with user context
      const newLead: Partial<Lead> = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        company: formData.company,
        source: formData.source,
        value: formData.value ? parseInt(formData.value) : undefined,
        priority: formData.priority,
        notes: formData.notes,
        status: userRole === 'admin' ? 'new' : 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        owner: user?.name
      };

      // Call the API to create the lead
      const createdLead = await createLead({
        ...newLead,
        createdById: user?.id // Add the user ID for backend tracking
      });

      // Call the parent handler with the created lead
      onCreateLead(createdLead);

      toast({
        title: "Lead Created",
        description: `${createdLead.name} has been ${
          createdLead.status === "pending"
            ? "submitted for approval"
            : "added to your leads"
        }`,
      });

      // Reset form
      setFormData({
        name: "",
        email: "",
        phone: "",
        company: "",
        source: "Website Form",
        value: "",
        priority: "medium",
        notes: ""
      });
      
      onOpenChange?.(false);
    } catch (error) {
      console.error('Error creating lead:', error);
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

  const DialogContent_component = (
    <DialogContent className="sm:max-w-[600px] bg-card">
      <DialogHeader>
        <DialogTitle className="text-xl font-semibold flex items-center">
          <Building2 className="h-5 w-5 mr-2 text-primary" />
          Create New Lead
        </DialogTitle>
        <DialogDescription>
          Add a new lead to your CRM. {userRole === 'employee' && "This lead will require admin approval before becoming active."}
        </DialogDescription>
      </DialogHeader>

      {userRole === 'employee' && (
        <Alert className="bg-warning/10 border-warning/20">
          <AlertCircle className="h-4 w-4 text-warning" />
          <AlertDescription className="text-black">
            <strong>Employee Notice:</strong> This lead will be marked as "Pending Approval" and will need to be approved by an administrator before it becomes active.
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Information */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-foreground">Contact Information</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="John Doe"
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
              <Label htmlFor="priority">Priority</Label>
              <Select value={formData.priority} onValueChange={(value: any) => handleChange('priority', value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="value">Est. Value ($)</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="value"
                  type="number"
                  value={formData.value}
                  onChange={(e) => handleChange('value', e.target.value)}
                  placeholder="25000"
                  className="pl-10"
                />
              </div>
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
            onClick={() => onOpenChange?.(false)}
          >
            Cancel
          </Button>
          <Button 
            type="submit" 
            disabled={isSubmitting}
            className="gradient-primary text-white"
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
        <DialogTrigger asChild>
          {trigger}
        </DialogTrigger>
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