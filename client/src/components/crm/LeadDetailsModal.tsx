import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import StatusBadge from "./StatusBadge";
import { Lead } from "./LeadCard";

// Extend the Lead interface to include firstName and lastName
interface ExtendedLead extends Lead {
  firstName?: string;
  lastName?: string;
}
import { 
  User, 
  Mail, 
  Phone, 
  Building2, 
  Calendar, 
  DollarSign, 
  FileText, 
  Tag, 
  Target,
  Edit,
  X,
  Clock,
  TrendingUp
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
  if (!lead) return null;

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
                  onClick={() => onEdit(lead)}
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
                      {getInitials(lead.name || `${lead.firstName || ''} ${lead.lastName || ''}`.trim())}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 space-y-3">
                    <div>
                      <h2 className="text-2xl font-bold text-foreground">{lead.name || `${lead.firstName || ''} ${lead.lastName || ''}`.trim()}</h2>
                      <p className="text-lg text-muted-foreground">{lead.company}</p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <StatusBadge status={lead.status} />
                      {lead.priority && (
                        <Badge className={getPriorityColor(lead.priority)}>
                          <Target className="h-3 w-3 mr-1" />
                          {lead.priority.charAt(0).toUpperCase() + lead.priority.slice(1)} Priority
                        </Badge>
                      )}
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
                      <p className="font-medium">{lead.email}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <Phone className="h-4 w-4 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Phone Number</p>
                      <p className="font-medium">{lead.phone || 'Not provided'}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <Building2 className="h-4 w-4 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Company</p>
                      <p className="font-medium">{lead.company}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-orange-100 rounded-lg">
                      <Tag className="h-4 w-4 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Source</p>
                      <p className="font-medium">{lead.source}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Notes Section */}
            {lead.notes && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <FileText className="h-5 w-5 mr-2 text-primary" />
                    Notes
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="bg-muted/30 rounded-lg p-4">
                    <p className="text-foreground whitespace-pre-wrap">{lead.notes}</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar Information */}
          <div className="space-y-6">
            {/* Key Metrics */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2 text-primary" />
                  Key Metrics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {lead.value && (
                  <div className="flex justify-between items-center p-3 bg-success/10 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <DollarSign className="h-4 w-4 text-success" />
                      <span className="text-sm text-muted-foreground">Est. Value</span>
                    </div>
                    <span className="font-bold text-success text-lg">
                      {formatCurrency(lead.value)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-center p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <Target className="h-4 w-4 text-primary" />
                    <span className="text-sm text-muted-foreground">Priority</span>
                  </div>
                  <Badge className={getPriorityColor(lead.priority || 'medium')}>
                    {(lead.priority || 'medium').charAt(0).toUpperCase() + (lead.priority || 'medium').slice(1)}
                  </Badge>
                </div>

                <div className="flex justify-between items-center p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <User className="h-4 w-4 text-primary" />
                    <span className="text-sm text-muted-foreground">Owner</span>
                  </div>
                  <span className="font-medium">
                    {lead.owner ? (typeof lead.owner === 'string' ? lead.owner : lead.owner.username) : 'Unassigned'}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Timeline */}
            {/* <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <Clock className="h-5 w-5 mr-2 text-primary" />
                  Timeline
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2"></div>
                    <div>
                      <p className="text-sm font-medium">Last Updated</p>
                      <p className="text-xs text-muted-foreground">{formatDate(lead.updatedAt)}</p>
                      <p className="text-xs text-muted-foreground">{getTimeSince(lead.updatedAt)}</p>
                    </div>
                  </div>
                  
                  <Separator />
                  
                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-muted-foreground rounded-full mt-2"></div>
                    <div>
                      <p className="text-sm font-medium">Created</p>
                      <p className="text-xs text-muted-foreground">{formatDate(lead.createdAt)}</p>
                      <p className="text-xs text-muted-foreground">{getTimeSince(lead.createdAt)}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card> */}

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
      </DialogContent>
    </Dialog>
  );
};

export default LeadDetailsModal;
