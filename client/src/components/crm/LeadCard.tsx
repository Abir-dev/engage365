import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import StatusBadge, { LeadStatus, PrismaLeadStatus } from "./StatusBadge";
import { Building2, Phone, Mail, User, Calendar, MoreHorizontal } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export interface Lead {
  id: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone: string;
  company: string;
  status: LeadStatus | PrismaLeadStatus;
  owner?: {
    id: string;
    username: string;
    email: string;
    role: string;
  };
  createdAt: string;
  updatedAt: string;
  source: string;
  value?: number;
  notes?: string;
  priority?: 'low' | 'medium' | 'high';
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

  const getFullName = (lead: Lead) => {
    return lead.name || `${lead.firstName || ''} ${lead.lastName || ''}`.trim();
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
              {getInitials(getFullName(lead))}
            </AvatarFallback>
          </Avatar>
          <div className="space-y-1">
            <h3 className="font-semibold text-lg text-foreground leading-none">
              {getFullName(lead)}
            </h3>
            <div className="flex items-center space-x-2">
              <StatusBadge status={lead.status} />
              {lead.priority && (
                <Badge className={`text-xs ${priorityColors[lead.priority]}`}>
                  {lead.priority}
                </Badge>
              )}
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
                <Building2 className="mr-2 h-4 w-4" />
                Edit Lead
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3">
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <Building2 className="h-4 w-4" />
            <span>{lead.company}</span>
          </div>
          
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <Mail className="h-4 w-4" />
            <span>{lead.email}</span>
          </div>
          
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <Phone className="h-4 w-4" />
            <span>{lead.phone}</span>
          </div>
        </div>

        {lead.value && (
          <div className="pt-2 border-t border-border">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Est. Value</span>
              <span className="font-semibold text-success">
                ${lead.value.toLocaleString()}
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-border text-xs text-muted-foreground">
          <div className="flex items-center space-x-1">
            <Calendar className="h-3 w-3" />
            <span>Created {formatDate(lead.createdAt)}</span>
          </div>
          {lead.owner && (
            <span>Owned by {typeof lead.owner === 'string' ? lead.owner : lead.owner.username}</span>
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