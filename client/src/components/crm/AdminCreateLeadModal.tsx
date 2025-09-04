import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Lead } from "./LeadCard";
import { LeadStatus } from "./StatusBadge";
import { TeamMember } from "./AssignLeadModal";
import { 
  Plus, 
  Building2, 
  User, 
  Mail, 
  Phone, 
  DollarSign, 
  AlertCircle,
  Crown,
  X,
  Target,
  Tag,
  Users,
  Calendar,
  CheckCircle
} from "lucide-react";

interface AdminCreateLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateLead: (leadData: Partial<Lead>) => Promise<void>;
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
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    source: "Website Form",
    value: "",
    priority: "medium" as 'low' | 'medium' | 'high',
    status: "new" as LeadStatus,
    notes: "",
    owner: "", // Admin can assign directly
    expectedCloseDate: "",
    industry: "",
    leadScore: "50"
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [currentStep, setCurrentStep] = useState(1);
  const [isValidating, setIsValidating] = useState(false);

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (step === 1) {
      // Basic Information Validation
      if (!formData.name.trim()) {
        newErrors.name = "Lead name is required";
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!formData.email.trim()) {
        newErrors.email = "Email is required";
      } else if (!emailRegex.test(formData.email)) {
        newErrors.email = "Please enter a valid email address";
      }

      if (!formData.company.trim()) {
        newErrors.company = "Company is required";
      }
    } else if (step === 2) {
      // Lead Details Validation
      if (formData.value && (isNaN(Number(formData.value)) || Number(formData.value) < 0)) {
        newErrors.value = "Please enter a valid positive number";
      }

      if (formData.leadScore && (isNaN(Number(formData.leadScore)) || Number(formData.leadScore) < 0 || Number(formData.leadScore) > 100)) {
        newErrors.leadScore = "Lead score must be between 0 and 100";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    setCurrentStep(currentStep - 1);
    setErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateStep(2)) {
      return;
    }

    setIsValidating(true);
    
    try {
      const leadData: Partial<Lead> = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        company: formData.company,
        source: formData.source,
        value: formData.value ? parseInt(formData.value) : undefined,
        priority: formData.priority,
        status: formData.status,
        notes: formData.notes,
        owner: formData.owner || undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      await onCreateLead(leadData);
      
      // Reset form
      setFormData({
        name: "",
        email: "",
        phone: "",
        company: "",
        source: "Website Form",
        value: "",
        priority: "medium",
        status: "new",
        notes: "",
        owner: "",
        expectedCloseDate: "",
        industry: "",
        leadScore: "50"
      });
      setCurrentStep(1);
      setErrors({});
      onClose();
    } catch (error) {
      console.error("Error creating lead:", error);
    } finally {
      setIsValidating(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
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
    "Other"
  ];

  const industries = [
    "Technology",
    "Healthcare",
    "Finance",
    "Education",
    "Manufacturing",
    "Retail",
    "Real Estate",
    "Consulting",
    "Non-Profit",
    "Government",
    "Other"
  ];

  const statuses: LeadStatus[] = ["new", "contacted", "qualified", "lost", "pending"];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low':
        return 'text-green-600 bg-green-50 border-green-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[800px] bg-card max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center">
            <Crown className="h-6 w-6 mr-2 text-yellow-500" />
            Admin: Create New Lead
          </DialogTitle>
          <DialogDescription>
            Create a new lead with advanced admin privileges including direct assignment and priority setting.
          </DialogDescription>
        </DialogHeader>

        {/* Progress Indicator */}
        <div className="flex items-center space-x-4 mb-6">
          <div className={`flex items-center space-x-2 ${currentStep >= 1 ? 'text-primary' : 'text-muted-foreground'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep >= 1 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
              1
            </div>
            <span className="text-sm font-medium">Basic Info</span>
          </div>
          <Separator orientation="horizontal" className="flex-1" />
          <div className={`flex items-center space-x-2 ${currentStep >= 2 ? 'text-primary' : 'text-muted-foreground'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep >= 2 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
              2
            </div>
            <span className="text-sm font-medium">Lead Details</span>
          </div>
        </div>

        <Alert className="bg-blue/10 border-blue/20 mb-6">
          <Crown className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-700">
            <strong>Admin Privileges:</strong> You can directly assign leads to team members, set any status, and create high-priority leads without approval.
          </AlertDescription>
        </Alert>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Basic Information */}
          {currentStep === 1 && (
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
                    <Label htmlFor="create-name" className="text-sm font-medium">
                      Full Name <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="create-name"
                        value={formData.name}
                        onChange={(e) => handleInputChange('name', e.target.value)}
                        placeholder="John Doe"
                        className={`pl-10 ${errors.name ? 'border-red-500' : ''}`}
                      />
                    </div>
                    {errors.name && (
                      <p className="text-sm text-red-500">{errors.name}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="create-email" className="text-sm font-medium">
                      Email Address <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="create-email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleInputChange('email', e.target.value)}
                        placeholder="john@company.com"
                        className={`pl-10 ${errors.email ? 'border-red-500' : ''}`}
                      />
                    </div>
                    {errors.email && (
                      <p className="text-sm text-red-500">{errors.email}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="create-phone" className="text-sm font-medium">
                      Phone Number
                    </Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="create-phone"
                        value={formData.phone}
                        onChange={(e) => handleInputChange('phone', e.target.value)}
                        placeholder="+1 (555) 123-4567"
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="create-company" className="text-sm font-medium">
                      Company <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="create-company"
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
                </div>

                <div className="space-y-2">
                  <Label htmlFor="create-industry" className="text-sm font-medium">
                    Industry
                  </Label>
                  <Select value={formData.industry} onValueChange={(value) => handleInputChange('industry', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select industry..." />
                    </SelectTrigger>
                    <SelectContent>
                      {industries.map((industry) => (
                        <SelectItem key={industry} value={industry}>
                          {industry}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 2: Lead Details */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Target className="h-5 w-5 mr-2 text-primary" />
                    Lead Details & Assignment
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="create-source" className="text-sm font-medium">
                        <Tag className="h-4 w-4 inline mr-1" />
                        Source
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
                      <Label htmlFor="create-priority" className="text-sm font-medium">
                        Priority Level
                      </Label>
                      <Select value={formData.priority} onValueChange={(value: 'low' | 'medium' | 'high') => handleInputChange('priority', value)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">
                            <div className="flex items-center">
                              <div className="w-2 h-2 rounded-full bg-green-500 mr-2"></div>
                              Low Priority
                            </div>
                          </SelectItem>
                          <SelectItem value="medium">
                            <div className="flex items-center">
                              <div className="w-2 h-2 rounded-full bg-yellow-500 mr-2"></div>
                              Medium Priority
                            </div>
                          </SelectItem>
                          <SelectItem value="high">
                            <div className="flex items-center">
                              <div className="w-2 h-2 rounded-full bg-red-500 mr-2"></div>
                              High Priority
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="create-status" className="text-sm font-medium">
                        Initial Status
                      </Label>
                      <Select value={formData.status} onValueChange={(value: LeadStatus) => handleInputChange('status', value)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {statuses.map((status) => (
                            <SelectItem key={status} value={status}>
                              {status.charAt(0).toUpperCase() + status.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="create-value" className="text-sm font-medium">
                        <DollarSign className="h-4 w-4 inline mr-1" />
                        Estimated Value ($)
                      </Label>
                      <Input
                        id="create-value"
                        type="number"
                        value={formData.value}
                        onChange={(e) => handleInputChange('value', e.target.value)}
                        placeholder="25000"
                        className={errors.value ? "border-red-500" : ""}
                      />
                      {errors.value && (
                        <p className="text-sm text-red-500">{errors.value}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="create-lead-score" className="text-sm font-medium">
                        Lead Score (0-100)
                      </Label>
                      <Input
                        id="create-lead-score"
                        type="number"
                        min="0"
                        max="100"
                        value={formData.leadScore}
                        onChange={(e) => handleInputChange('leadScore', e.target.value)}
                        placeholder="50"
                        className={errors.leadScore ? "border-red-500" : ""}
                      />
                      {errors.leadScore && (
                        <p className="text-sm text-red-500">{errors.leadScore}</p>
                      )}
                    </div>
                  </div>

                  {/* Team Assignment */}
                  {teamMembers.length > 0 && (
                    <div className="space-y-2">
                      <Label htmlFor="create-owner" className="text-sm font-medium">
                        <Users className="h-4 w-4 inline mr-1" />
                        Assign to Team Member (Optional)
                      </Label>
                      <Select value={formData.owner} onValueChange={(value) => handleInputChange('owner', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Leave unassigned or select team member..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unassigned">Unassigned</SelectItem>
                          {teamMembers.map((member) => (
                            <SelectItem key={member.id} value={member.name}>
                              <div className="flex items-center space-x-2">
                                <User className="h-4 w-4" />
                                <span>{member.name}</span>
                                <Badge variant="outline" className="text-xs">
                                  {member.role.replace('_', ' ')}
                                </Badge>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="create-expected-close" className="text-sm font-medium">
                      <Calendar className="h-4 w-4 inline mr-1" />
                      Expected Close Date
                    </Label>
                    <Input
                      id="create-expected-close"
                      type="date"
                      value={formData.expectedCloseDate}
                      onChange={(e) => handleInputChange('expectedCloseDate', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="create-notes" className="text-sm font-medium">
                      Additional Notes
                    </Label>
                    <Textarea
                      id="create-notes"
                      value={formData.notes}
                      onChange={(e) => handleInputChange('notes', e.target.value)}
                      placeholder="Additional information about this lead, context, or special requirements..."
                      rows={4}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Summary Card */}
              <Card className="border-2 border-primary/20">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <CheckCircle className="h-5 w-5 mr-2 text-green-600" />
                    Lead Summary
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <strong>Contact:</strong> {formData.name} ({formData.email})
                    </div>
                    <div>
                      <strong>Company:</strong> {formData.company}
                    </div>
                    <div className="flex items-center">
                      <strong>Priority:</strong>
                      <Badge className={`ml-2 text-xs ${getPriorityColor(formData.priority)}`}>
                        {formData.priority.charAt(0).toUpperCase() + formData.priority.slice(1)}
                      </Badge>
                    </div>
                    <div>
                      <strong>Value:</strong> {formData.value ? `$${parseInt(formData.value).toLocaleString()}` : 'Not specified'}
                    </div>
                    <div>
                      <strong>Source:</strong> {formData.source}
                    </div>
                    <div>
                      <strong>Assigned to:</strong> {formData.owner || 'Unassigned'}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex justify-between pt-6 border-t">
            <div className="flex space-x-2">
              {currentStep > 1 && (
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={handlePrevious}
                  disabled={isSubmitting || isValidating}
                >
                  Previous
                </Button>
              )}
            </div>

            <div className="flex space-x-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
                disabled={isSubmitting || isValidating}
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>

              {currentStep == 2 ? (
                <Button 
                  type="button" 
                  onClick={handleNext}
                  className="gradient-primary text-white"
                >
                  Next Step
                </Button>
              ) : null}
              {currentStep < 3 ? (
                <Button 
                  type="button" 
                  onClick={handleNext}
                  className="gradient-primary text-white"
                >
                  Next Step
                </Button>
              ) : (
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
                      <Plus className="h-4 w-4 mr-2" />
                      Create Lead
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AdminCreateLeadModal;
