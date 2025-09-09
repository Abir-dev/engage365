import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import StatusBadge, { LeadStatus, PrismaLeadStatus } from "./StatusBadge";
import { Phone, Mail, User, Calendar, MoreHorizontal, Tag } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
// import { Lead } from "@/services/leadsService";

export interface Lead {
  id: string;
  
  // New schema fields
  leadId?: string;
  date?: string;
  leadModifiedBy?: string;
  leadType?: string;
  customerName?: string;
  contactNumber?: string;
  alternativeNo?: string;
  emailId?: string;
  education?: string;
  passOutYear?: string;
  productOfInterest?: string;
  followUpDate?: string;
  currentStatus?: LeadStatus | PrismaLeadStatus;
  remarks?: string;
  
  // Legacy fields for backward compatibility
  name?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  company?: string;
  status?: LeadStatus | PrismaLeadStatus;
  source?: string;
  value?: number;
  priority?: 'low' | 'medium' | 'high';
  notes?: string;
  owner?: string | {
    id: string;
    username: string;
    email: string;
    role: string;
  };
  
  // User relationships
  createdBy?: {
    id: string;
    username: string;
    email: string;
    role: string;
  };
  modifiedUser?: {
    id: string;
    username: string;
    email: string;
    role: string;
  };
  
  // Timestamps
  createdAt: string;
  updatedAt: string;
}

interface LeadCardProps {
  lead: Lead;
  onEdit?: (lead: Lead) => void;
  onViewDetails?: (lead: Lead) => void;
  onStatusChange?: (leadId: string, status: LeadStatus | PrismaLeadStatus) => void;
  showActions?: boolean;
}

const LeadCard = ({ lead, onEdit, onViewDetails, onStatusChange, showActions = true }: LeadCardProps) => {
  const getInitials = (name: string | undefined) => {
    if (!name) return '??';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const getDisplayName = (lead: Lead) => {
    return lead.customerName || lead.name || `${lead.firstName || ''} ${lead.lastName || ''}`.trim();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const priorityColors = {
    low: 'bg-gray-100 text-gray-800',
    medium: 'bg-blue-100 text-blue-800', 
    high: 'bg-red-100 text-red-800'
  };

  return (
    <Card className="crm-card hover:shadow-lg transition-all duration-200">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
        <div className="flex items-start space-x-3">
          <Avatar className="h-12 w-12">
            <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
              {getInitials(getDisplayName(lead))}
            </AvatarFallback>
          </Avatar>
          <div className="space-y-1">
            <h3 className="font-semibold text-lg text-foreground leading-none">
              {getDisplayName(lead)}
            </h3>
            <div className="flex items-center space-x-2">
              <StatusBadge status={(lead.currentStatus as any) || (lead.status as any)} />
            </div>
          </div>
        </div>
        
        {showActions && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-popover">
              <DropdownMenuItem onClick={() => onViewDetails?.(lead)}>
                <User className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit?.(lead)}>
                <User className="mr-2 h-4 w-4" />
                Edit Lead
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3">
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <Mail className="h-4 w-4" />
            <span>{lead.emailId || '—'}</span>
          </div>
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <Phone className="h-4 w-4" />
            <span>{lead.contactNumber || '—'}</span>
          </div>
          {lead.productOfInterest && (
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <Tag className="h-4 w-4" />
              <span>{lead.productOfInterest}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border text-xs text-muted-foreground">
          <div className="flex items-center space-x-1">
            <Calendar className="h-3 w-3" />
            <span>Created {formatDate(lead.createdAt)}</span>
          </div>
          {lead.owner && (
            <div className="flex items-center space-x-1">
              <User className="h-3 w-3" />
              <span>Owner: {typeof lead.owner === 'string' ? lead.owner : (lead.owner as any).username}</span>
            </div>
          )}
        </div>

        {showActions && (
          <div className="flex space-x-2 pt-2">
            <Button 
              variant="outline" 
              size="sm" 
              className="flex-1"
              onClick={() => onViewDetails?.(lead)}
            >
              View Details
            </Button>
            <Button 
              size="sm" 
              className="flex-1 gradient-primary text-white"
              onClick={() => onEdit?.(lead)}
            >
              Edit Lead
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default LeadCard;