import { useEffect, useMemo, useState } from "react";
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
import { Mail, Search, Send, User, Calendar, FileText, Plus, Save, Trash2 } from "lucide-react";
import { listEmailTemplates, createEmailTemplate, updateEmailTemplate, deleteEmailTemplate, EmailTemplate } from "@/services/emailTemplatesService";

interface EmailLibraryProps {
  leads: Lead[];
  userRole: "admin" | "employee" | "team_lead";
  currentUser?: { id: string; name: string; email?: string };
}

type SavedTemplate = EmailTemplate;

const EmailLibrary = ({ leads, userRole, currentUser }: EmailLibraryProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailContent, setEmailContent] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("none");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [templates, setTemplates] = useState<SavedTemplate[]>([]);

  // Admin-only: create template dialog state
  const [isCreateTemplateOpen, setIsCreateTemplateOpen] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [newTemplateSubject, setNewTemplateSubject] = useState("");
  const [newTemplateContent, setNewTemplateContent] = useState("");

  // Admin-only: manage templates dialog state
  const [isManageTemplatesOpen, setIsManageTemplatesOpen] = useState(false);
  const [manageSelectedId, setManageSelectedId] = useState<string>("none");
  const [manageName, setManageName] = useState("");
  const [manageSubject, setManageSubject] = useState("");
  const [manageContent, setManageContent] = useState("");

  // Load templates from backend
  useEffect(() => {
    (async () => {
      try {
        const data = await listEmailTemplates();
        setTemplates(data);
      } catch (e) {
        console.error('Failed to load email templates', e);
        setTemplates([]);
      }
    })();
  }, []);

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
      // Employee can only see leads they have access to(already filtered by backend)
      roleFilteredLeads = leads;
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

  const selectedTemplate = useMemo(
    () => templates.find(t => t.id === selectedTemplateId),
    [templates, selectedTemplateId]
  );

  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplateId(templateId);
    if (templateId === "none") {
      return; // do not modify content
    }
    const tmpl = templates.find(t => t.id === templateId);
    if (tmpl) {
      if (tmpl.subject) {
        setEmailSubject(tmpl.subject);
      }
      setEmailContent(tmpl.content);
    }
  };

  const handleCreateTemplate = () => {
    setIsCreateTemplateOpen(true);
    setNewTemplateName("");
    setNewTemplateSubject("");
    setNewTemplateContent("");
  };

  const handleSaveTemplate = () => {
    if (!newTemplateName.trim() || !newTemplateSubject.trim() || !newTemplateContent.trim()) return;
    (async () => {
      try {
        const created = await createEmailTemplate({
          name: newTemplateName.trim(),
          subject: newTemplateSubject.trim(),
          content: newTemplateContent
        });
        const updated = [...templates, created];
        setTemplates(updated);
        setIsCreateTemplateOpen(false);
        setSelectedTemplateId(created.id);
        setEmailSubject(created.subject || "");
        setEmailContent(created.content);
      } catch (e) {
        console.error('Failed to create template', e);
        alert('Failed to create template');
      }
    })();
  };

  const openManageTemplates = () => {
    setIsManageTemplatesOpen(true);
    // preselect first template if exists
    if (templates.length > 0) {
      const first = templates[0];
      setManageSelectedId(first.id);
      setManageName(first.name);
      setManageSubject(first.subject || "");
      setManageContent(first.content);
    } else {
      setManageSelectedId("none");
      setManageName("");
      setManageSubject("");
      setManageContent("");
    }
  };

  const handleManageSelect = (templateId: string) => {
    setManageSelectedId(templateId);
    const tmpl = templates.find(t => t.id === templateId);
    setManageName(tmpl?.name || "");
    setManageSubject(tmpl?.subject || "");
    setManageContent(tmpl?.content || "");
  };

  const handleManageSave = () => {
    if (manageSelectedId === "none") return;
    (async () => {
      try {
        const updatedTmpl = await updateEmailTemplate(manageSelectedId, {
          name: manageName.trim(),
          subject: manageSubject.trim(),
          content: manageContent
        });
        const updated = templates.map(t => t.id === manageSelectedId ? updatedTmpl : t);
        setTemplates(updated);
        if (selectedTemplateId === manageSelectedId) {
          if (updatedTmpl.subject) setEmailSubject(updatedTmpl.subject);
          setEmailContent(updatedTmpl.content);
        }
      } catch (e) {
        console.error('Failed to update template', e);
        alert('Failed to update template');
      }
    })();
  };

  const handleManageDelete = () => {
    if (manageSelectedId === "none") return;
    (async () => {
      try {
        await deleteEmailTemplate(manageSelectedId);
        const updated = templates.filter(t => t.id !== manageSelectedId);
        setTemplates(updated);
        if (updated.length > 0) {
          setManageSelectedId(updated[0].id);
          setManageName(updated[0].name);
          setManageSubject(updated[0].subject || "");
          setManageContent(updated[0].content);
        } else {
          setManageSelectedId("none");
          setManageName("");
          setManageSubject("");
          setManageContent("");
        }
        if (selectedTemplateId === manageSelectedId) {
          setSelectedTemplateId("none");
        }
      } catch (e) {
        console.error('Failed to delete template', e);
        alert('Failed to delete template');
      }
    })();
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
          <p className="text-muted-foreground">
            Send emails to your leads with email addresses
          </p>
        </div>
        <Badge variant="outline" className="px-3 py-1">
          <Mail className="h-4 w-4 mr-2" />
          {filteredLeads.length} Leads
        </Badge>
      </div>

      {/* Admin-only: Create template */}
      {userRole === "admin" && (
        <div className="flex justify-end gap-2">
          <Dialog open={isCreateTemplateOpen} onOpenChange={setIsCreateTemplateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" onClick={handleCreateTemplate}>
                <Plus className="h-4 w-4 mr-2" />
                New Template
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create Email Template</DialogTitle>
                <DialogDescription>
                  Create a reusable template. It will be available for all users.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Template Name</label>
                  <Input
                    value={newTemplateName}
                    onChange={(e) => setNewTemplateName(e.target.value)}
                    placeholder="e.g. Follow-up After Demo"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Template Subject</label>
                  <Input
                    value={newTemplateSubject}
                    onChange={(e) => setNewTemplateSubject(e.target.value)}
                    placeholder="e.g. Thanks for your time today"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Template Content</label>
                  <Textarea
                    value={newTemplateContent}
                    onChange={(e) => setNewTemplateContent(e.target.value)}
                    placeholder="Write your email content..."
                    rows={8}
                  />
                </div>
              </div>
              <DialogFooter className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setIsCreateTemplateOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveTemplate} disabled={!newTemplateName || !newTemplateSubject || !newTemplateContent}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Template
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={isManageTemplatesOpen} onOpenChange={setIsManageTemplatesOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" onClick={openManageTemplates} disabled={templates.length === 0}>
                Manage Templates
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Manage Templates</DialogTitle>
                <DialogDescription>
                  Edit or delete existing templates.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Select Template</label>
                  <Select value={manageSelectedId} onValueChange={handleManageSelect}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a template" />
                    </SelectTrigger>
                    <SelectContent>
                      {templates.map((template) => (
                        <SelectItem key={template.id} value={template.id}>
                          {template.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium">Template Name</label>
                  <Input
                    value={manageName}
                    onChange={(e) => setManageName(e.target.value)}
                    placeholder="Template name"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Template Subject</label>
                  <Input
                    value={manageSubject}
                    onChange={(e) => setManageSubject(e.target.value)}
                    placeholder="Template subject"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Template Content</label>
                  <Textarea
                    value={manageContent}
                    onChange={(e) => setManageContent(e.target.value)}
                    placeholder="Template content..."
                    rows={8}
                  />
                </div>
              </div>
              <DialogFooter className="flex gap-2 justify-between">
                <Button
                  variant="destructive"
                  onClick={handleManageDelete}
                  disabled={manageSelectedId === "none"}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setIsManageTemplatesOpen(false)}>
                    Close
                  </Button>
                  <Button onClick={handleManageSave} disabled={!manageName || !manageSubject || !manageContent || manageSelectedId === "none"}>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </Button>
                </div>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      )}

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
                        <Select value={selectedTemplateId} onValueChange={handleTemplateChange}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a template (optional)" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem key="none" value="none">None</SelectItem>
                            {templates.map((template) => (
                              <SelectItem key={template.id} value={template.id}>
                                {template.name}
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
