import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import StatusBadge from "./StatusBadge";
import { Lead } from "@/services/leadsService";

// Extend the Lead interface to include firstName and lastName
interface ExtendedLead extends Lead {
  firstName?: string;
  lastName?: string;
}
import { 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  Tag,
  Edit,
  Users,
  UserCheck,
  ArrowRight
} from "lucide-react";

interface LeadDetailsModalProps {
  lead: ExtendedLead | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: (lead: ExtendedLead) => void;
  userRole?: 'admin' | 'team_lead' | 'employee';
}

const LeadDetailsModal = ({ 
  lead, 
  isOpen, 
  onClose, 
  onEdit,
  userRole = 'employee' 
}: LeadDetailsModalProps) => {
  const [currentLead, setCurrentLead] = useState<ExtendedLead | null>(lead);

  // Update currentLead when lead prop changes
  useEffect(() => {
    setCurrentLead(lead);
  }, [lead]);

  if (!currentLead) return null;

  const getInitials = (name: string | undefined) => {
    if (!name) return '??';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getTimeSince = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      return 'Less than an hour ago';
    } else if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-4">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-bold flex items-center">
              <User className="h-6 w-6 mr-3 text-primary" />
              Lead Details
            </DialogTitle>
            <div className="flex items-center space-x-2">
              {(userRole === 'admin' || userRole === 'team_lead') && onEdit && (
                <Button 
                  size="sm" 
                  onClick={() => onEdit(currentLead)}
                  className="gradient-primary text-white mr-5 mt-1"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Lead
                </Button>
              )}
              {/* <Button size="sm" variant="outline" onClick={onClose}>
                <X className="h-4 w-4" />
              </Button> */}
            </div>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Information */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header Card */}
            <Card className="border-2 border-primary/20">
              <CardContent className="p-6">
                <div className="flex items-start space-x-4">
                  <Avatar className="h-16 w-16">
                    <AvatarFallback className="bg-primary text-primary-foreground font-bold text-xl">
                      {getInitials((currentLead.customerName || currentLead.name || `${currentLead.firstName || ''} ${currentLead.lastName || ''}`.trim()))}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 space-y-3">
                    <div>
                      <h2 className="text-2xl font-bold text-foreground">{currentLead.customerName || currentLead.name || `${currentLead.firstName || ''} ${currentLead.lastName || ''}`.trim()}</h2>
                    </div>
                    <div className="flex items-center space-x-3">
                      <StatusBadge status={(currentLead.currentStatus as any) || (currentLead.status as any)} />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Contact Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <Mail className="h-5 w-5 mr-2 text-primary" />
                  Contact Information
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Mail className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Email Address</p>
                      <p className="font-medium">{currentLead.emailId || '—'}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <Phone className="h-4 w-4 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Phone Number</p>
                      <p className="font-medium">{currentLead.contactNumber || 'Not provided'}</p>
                    </div>
                  </div>
                  {currentLead.alternativeNo && (
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <Phone className="h-4 w-4 text-green-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Alternate Number</p>
                        <p className="font-medium">{currentLead.alternativeNo}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-orange-100 rounded-lg">
                      <Tag className="h-4 w-4 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Lead Type</p>
                      <p className="font-medium">{currentLead.leadType || '—'}</p>
                    </div>
                  </div>
                  {currentLead.productOfInterest && (
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-orange-100 rounded-lg">
                        <Tag className="h-4 w-4 text-orange-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Product of Interest</p>
                        <p className="font-medium">{currentLead.productOfInterest}</p>
                      </div>
                    </div>
                  )}
                  {(currentLead.education || currentLead.passOutYear) && (
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-orange-100 rounded-lg">
                        <Tag className="h-4 w-4 text-orange-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Education</p>
                        <p className="font-medium">{currentLead.education || '—'}{currentLead.passOutYear ? ` • ${currentLead.passOutYear}` : ''}</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Remarks Section */}
            {currentLead.remarks && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Remarks</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="bg-muted/30 rounded-lg p-4">
                    <p className="text-foreground whitespace-pre-wrap">{currentLead.remarks}</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar Information */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Lead Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Lead ID</span>
                    <span className="font-medium">{currentLead.leadId || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Date</span>
                    <span className="font-medium">{currentLead.date ? new Date(currentLead.date).toLocaleDateString() : '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Follow-up Date</span>
                    <span className="font-medium">{currentLead.followUpDate ? new Date(currentLead.followUpDate).toLocaleDateString() : '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Current Status</span>
                    <span className="font-medium">{(currentLead.currentStatus as any) || '—'}</span>
                  </div>
                </div>
                
                {/* User Information Section */}
                <div className="pt-3 border-t border-border space-y-3">
                  {/* Owner Information */}
                  {currentLead.owner && (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Owner</span>
                      </div>
                      <span className="font-medium text-primary">
                        {typeof currentLead.owner === 'string' ? currentLead.owner : (currentLead.owner as any).username}
                      </span>
                    </div>
                  )}
                  
                  {/* Last Modified By Information */}
                  {currentLead.modifiedUser && (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <UserCheck className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Last Modified By</span>
                      </div>
                      <span className="font-medium text-primary">
                        {currentLead.modifiedUser.username}
                      </span>
                    </div>
                  )}
                  
                  {/* Created By Information */}
                  {currentLead.createdBy && (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Created By</span>
                      </div>
                      <span className="font-medium text-primary">
                        {currentLead.createdBy.username}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>


            {/* Quick Actions */}
            {/* <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  className="w-full justify-start" 
                  variant="outline"
                  onClick={() => window.open(`mailto:${lead.email}`, '_blank')}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Send Email
                </Button>
                
                {lead.phone && (
                  <Button 
                    className="w-full justify-start" 
                    variant="outline"
                    onClick={() => window.open(`tel:${lead.phone}`, '_blank')}
                  >
                    <Phone className="h-4 w-4 mr-2" />
                    Call Lead
                  </Button>
                )}
                
                {(userRole === 'admin' || userRole === 'team_lead') && onEdit && (
                  <Button 
                    className="w-full justify-start gradient-primary text-white"
                    onClick={() => onEdit(lead)}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Details
                  </Button>
                )}
              </CardContent>
            </Card> */}
          </div>
        </div>

        {/* Full-Width Timeline */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-lg flex items-center">
              <Calendar className="h-5 w-5 mr-2 text-primary" />
              Timeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              {/* Created Event */}
              <div className="flex flex-col items-center text-center flex-1">
                <div className="w-4 h-4 bg-muted-foreground rounded-full mb-3"></div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">Created</p>
                  <p className="text-xs text-muted-foreground">{formatDate(currentLead.createdAt)}</p>
                  <p className="text-xs text-muted-foreground">{getTimeSince(currentLead.createdAt)}</p>
                  {currentLead.createdBy && (
                    <p className="text-xs text-primary font-medium">by {currentLead.createdBy.username}</p>
                  )}
                </div>
              </div>
              
              {/* Arrow and Connecting Line */}
              <div className="flex items-center justify-center flex-1 px-8">
                <div className="flex-1 h-px bg-border relative">
                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                    <ArrowRight className="h-4 w-4 text-primary" />
                  </div>
                </div>
              </div>
              
              {/* Last Updated Event */}
              <div className="flex flex-col items-center text-center flex-1">
                <div className="w-4 h-4 bg-primary rounded-full mb-3"></div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">Last Updated</p>
                  <p className="text-xs text-muted-foreground">{formatDate(currentLead.updatedAt)}</p>
                  <p className="text-xs text-muted-foreground">{getTimeSince(currentLead.updatedAt)}</p>
                  {currentLead.modifiedUser && (
                    <p className="text-xs text-primary font-medium">by {currentLead.modifiedUser.username}</p>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  );
};

export default LeadDetailsModal;
