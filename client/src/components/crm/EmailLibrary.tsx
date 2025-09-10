import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Lead } from "@/services/leadsService";
import { Mail, Search, Send, User, Calendar, FileText } from "lucide-react";

interface EmailLibraryProps {
  leads: Lead[];
  userRole: "admin" | "employee" | "team_lead";
  currentUser?: { id: string; name: string; email?: string };
}

const EmailLibrary = ({ leads, userRole, currentUser }: EmailLibraryProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailContent, setEmailContent] = useState("");
  const [emailTemplate, setEmailTemplate] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Filter leads based on user role and email availability
  // This should match the filtering logic used in the respective dashboards
  const getFilteredLeads = () => {
    let roleFilteredLeads;
    
    if (userRole === "admin") {
      // Admin can see all leads (no additional filtering needed)
      roleFilteredLeads = leads;
    } else if (userRole === "team_lead") {
      // Team lead can see leads they have access to (already filtered by backend)
      roleFilteredLeads = leads;
    } else {
      // Employee can only see leads they created
      roleFilteredLeads = leads.filter(lead => lead.createdBy?.id === currentUser?.id);
    }

    // Only show leads that have valid email addresses
    return roleFilteredLeads.filter(lead => 
      lead.emailId && lead.emailId.trim() !== ""
    );
  };

  const roleFilteredLeads = getFilteredLeads();
  const filteredLeads = roleFilteredLeads.filter(lead =>
    lead.emailId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    lead.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    lead.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Debug logging for filtering
  console.log('EmailLibrary - Debug filtering:', {
    userRole,
    totalLeads: leads.length,
    roleFilteredLeads: roleFilteredLeads.length,
    finalFilteredLeads: filteredLeads.length,
    searchTerm
  });

  const emailTemplates = [
    { value: "welcome", label: "Welcome Email" },
    { value: "follow_up", label: "Follow-up Email" },
    { value: "meeting_reminder", label: "Meeting Reminder" },
    { value: "proposal", label: "Proposal Email" },
    { value: "custom", label: "Custom Email" }
  ];

  const getTemplateContent = (template: string) => {
    const templates = {
      welcome: `Dear ${selectedLead?.customerName || selectedLead?.name || 'Valued Customer'},

Welcome to our services! We're excited to have you on board.

Best regards,
${currentUser?.name || 'Your Team'}`,
      follow_up: `Dear ${selectedLead?.customerName || selectedLead?.name || 'Valued Customer'},

I hope this email finds you well. I wanted to follow up on our recent conversation.

Please let me know if you have any questions.

Best regards,
${currentUser?.name || 'Your Team'}`,
      meeting_reminder: `Dear ${selectedLead?.customerName || selectedLead?.name || 'Valued Customer'},

This is a friendly reminder about our upcoming meeting.

Looking forward to speaking with you.

Best regards,
${currentUser?.name || 'Your Team'}`,
      proposal: `Dear ${selectedLead?.customerName || selectedLead?.name || 'Valued Customer'},

Please find attached our proposal for your consideration.

I'm available to discuss any questions you may have.

Best regards,
${currentUser?.name || 'Your Team'}`
    };
    return templates[template as keyof typeof templates] || "";
  };

  const handleTemplateChange = (template: string) => {
    setEmailTemplate(template);
    if (template !== "custom") {
      setEmailContent(getTemplateContent(template));
    }
  };

  const handleSendEmail = async () => {
    if (!selectedLead?.emailId) {
      alert("No email address available for this lead");
      return;
    }

    if (!emailSubject.trim() || !emailContent.trim()) {
      alert("Please fill in both subject and content before sending");
      return;
    }

    try {
      // Create Gmail URL with pre-filled email
      const gmailUrl = createGmailUrl(selectedLead.emailId, emailSubject, emailContent);
      
      // Open Gmail in a new tab
      window.open(gmailUrl, '_blank');
      
      // Show success message
      alert("Gmail opened with your email ready to send!");
      
      // Close dialog and reset form
      setIsDialogOpen(false);
      setEmailSubject("");
      setEmailContent("");
      setEmailTemplate("");
      setSelectedLead(null);
      
    } catch (error) {
      console.error("Error opening Gmail:", error);
      alert("Failed to open Gmail. Please try again.");
    }
  };

  const createGmailUrl = (to: string, subject: string, body: string) => {
    // Encode the parameters for URL
    const encodedTo = encodeURIComponent(to);
    const encodedSubject = encodeURIComponent(subject);
    const encodedBody = encodeURIComponent(body);
    
    // Create Gmail compose URL with additional parameters for better experience
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodedTo}&su=${encodedSubject}&body=${encodedBody}&tf=1`;
    
    return gmailUrl;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Email Library</h2>
          <p className="text-muted-foreground">
            Send emails to your leads with email addresses
          </p>
        </div>
        <Badge variant="outline" className="px-3 py-1">
          <Mail className="h-4 w-4 mr-2" />
          {filteredLeads.length} Leads
        </Badge>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input
          placeholder="Search leads by name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Leads Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredLeads.map((lead) => (
          <Card key={lead.id} className="crm-card hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold">
                  {lead.customerName || lead.name || "Unnamed Lead"}
                </CardTitle>
                <Dialog open={isDialogOpen && selectedLead?.id === lead.id} onOpenChange={(open) => {
                  setIsDialogOpen(open);
                  if (open) {
                    setSelectedLead(lead);
                  } else {
                    setSelectedLead(null);
                  }
                }}>
                  <DialogTrigger asChild>
                    <Button size="sm" variant="outline">
                      <Mail className="h-4 w-4 mr-2" />
                      Send Email
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Compose Email</DialogTitle>
                      <DialogDescription>
                        Create an email template for {lead.customerName || lead.name}. Click "Open Gmail" to send via Gmail.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium">Email Template</label>
                        <Select value={emailTemplate} onValueChange={handleTemplateChange}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a template" />
                          </SelectTrigger>
                          <SelectContent>
                            {emailTemplates.map((template) => (
                              <SelectItem key={template.value} value={template.value}>
                                {template.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="text-sm font-medium">Subject</label>
                        <Input
                          value={emailSubject}
                          onChange={(e) => setEmailSubject(e.target.value)}
                          placeholder="Email subject"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Content</label>
                        <Textarea
                          value={emailContent}
                          onChange={(e) => setEmailContent(e.target.value)}
                          placeholder="Email content"
                          rows={8}
                        />
                      </div>
                    </div>
                    <DialogFooter className="flex-col sm:flex-row gap-2">
                      <div className="text-xs text-muted-foreground flex-1">
                        💡 This will open Gmail in a new tab with your email ready to send
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button 
                          onClick={handleSendEmail} 
                          disabled={!emailSubject || !emailContent}
                          className="gradient-primary text-white"
                        >
                          Open Gmail
                        </Button>
                      </div>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <Mail className="h-4 w-4" />
                <span>{lead.emailId || "No email"}</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <User className="h-4 w-4" />
                <span>{lead.leadType || "Unknown type"}</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>Created {formatDate(lead.createdAt)}</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <FileText className="h-4 w-4" />
                <span>Status: {lead.status || "Unknown"}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredLeads.length === 0 && (
        <div className="text-center py-12">
          <Mail className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">
            {searchTerm 
              ? "No leads with email addresses found matching your search" 
              : "No leads with email addresses available"}
          </p>
          <p className="text-sm text-muted-foreground mt-2">
            Only leads with valid email addresses are shown here
          </p>
        </div>
      )}
    </div>
  );
};

export default EmailLibrary;
