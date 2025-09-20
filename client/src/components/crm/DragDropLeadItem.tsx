import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { 
  GripVertical, 
  Mail, 
  Phone, 
  Building, 
  Calendar,
  ArrowRight,
  Check,
  X
} from "lucide-react";
import { Lead } from "@/services/leadsService";
import { TeamMember } from "./AssignLeadModal";
import StatusBadge from "./StatusBadge";

interface DragDropLeadItemProps {
  lead: Lead;
  isDragging?: boolean;
  isDropTarget?: boolean;
  onDragStart?: (leadId: string) => void;
  onDragEnd?: () => void;
  onDrop?: (leadId: string, targetUserId: string) => void;
  onReassign?: (leadId: string, fromUserId: string, toUserId: string) => void;
  teamMembers?: TeamMember[];
  showReassignmentPreview?: boolean;
  targetMember?: TeamMember | null;
}

const DragDropLeadItem = ({
  lead,
  isDragging = false,
  isDropTarget = false,
  onDragStart,
  onDragEnd,
  onDrop,
  onReassign,
  teamMembers = [],
  showReassignmentPreview = false,
  targetMember = null
}: DragDropLeadItemProps) => {
  const [showPreview, setShowPreview] = useState(false);
  const [hoveredMember, setHoveredMember] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent) => {
    if (lead?.id) {
      e.dataTransfer.setData('text/plain', lead.id);
      e.dataTransfer.effectAllowed = 'move';
      onDragStart?.(lead.id);
    }
  };

  const handleDragEnd = () => {
    onDragEnd?.();
    setShowPreview(false);
    setHoveredMember(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetUserId: string) => {
    e.preventDefault();
    const draggedLeadId = e.dataTransfer.getData('text/plain');
    onDrop?.(draggedLeadId, targetUserId);
  };

  const confirmReassignment = () => {
    if (targetMember && lead?.id) {
      const currentOwnerId = typeof lead.owner === 'object' ? lead.owner?.id : lead.owner;
      if (currentOwnerId) {
        onReassign?.(lead.id, currentOwnerId, targetMember.id);
      }
    }
    setShowPreview(false);
  };

  const cancelReassignment = () => {
    setShowPreview(false);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const currentOwner = typeof lead?.owner === 'object' ? lead.owner : null;

  return (
    <>
      <Card 
        className={`
          transition-all duration-200 cursor-move
          ${isDragging ? 'opacity-50 scale-95 shadow-lg' : 'hover:shadow-md'}
          ${isDropTarget ? 'border-2 border-primary border-dashed bg-primary/5' : ''}
          ${showReassignmentPreview ? 'border-2 border-blue-300 bg-blue-50' : ''}
        `}
        draggable
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragOver={handleDragOver}
      >
        <CardContent className="p-4">
          <div className="flex items-start space-x-3">
            {/* Drag Handle */}
            <div className="flex-shrink-0 mt-1">
              <GripVertical className="h-4 w-4 text-muted-foreground" />
            </div>

            {/* Lead Info */}
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <div className="font-medium text-sm">
                  {lead?.customerName || lead?.name || 'Unknown Lead'}
                </div>
                <StatusBadge status={lead?.currentStatus || lead?.status} size="sm" />
              </div>

              <div className="space-y-1 text-xs text-muted-foreground">
                <div className="flex items-center space-x-4">
                  <span className="flex items-center">
                    <Mail className="h-3 w-3 mr-1" />
                    {lead?.emailId || lead?.email || 'No email'}
                  </span>
                  <span className="flex items-center">
                    <Phone className="h-3 w-3 mr-1" />
                    {lead?.contactNumber || lead?.phone || 'No phone'}
                  </span>
                </div>
                
                {lead?.company && (
                  <div className="flex items-center">
                    <Building className="h-3 w-3 mr-1" />
                    {lead.company}
                  </div>
                )}
                
                <div className="flex items-center justify-between">
                  <span className="flex items-center">
                    <Calendar className="h-3 w-3 mr-1" />
                    Updated: {lead?.updatedAt ? formatDate(lead.updatedAt) : 'Unknown'}
                  </span>
                  {lead?.value && (
                    <Badge variant="secondary" className="text-xs">
                      ${lead.value.toLocaleString()}
                    </Badge>
                  )}
                </div>
              </div>

              {/* Current Owner */}
              {currentOwner && (
                <div className="flex items-center mt-2 p-2 bg-muted/30 rounded">
                  <Avatar className="h-6 w-6 mr-2">
                    <AvatarFallback className="text-xs">
                      {(currentOwner.username || 'U').charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="text-xs">
                    <div className="font-medium">{currentOwner.username || 'Unknown'}</div>
                    <div className="text-muted-foreground capitalize">
                      {(currentOwner.role || 'unknown').replace('_', ' ')}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Reassignment Preview */}
          {showReassignmentPreview && targetMember && (
            <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-medium">Reassign to:</span>
                  <div className="flex items-center space-x-2">
                    <Avatar className="h-6 w-6">
                      <AvatarFallback className="text-xs">
                        {(targetMember.name || 'U').charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="text-sm">
                      <div className="font-medium">{targetMember.name || 'Unknown'}</div>
                      <div className="text-xs text-muted-foreground">{targetMember.email || 'No email'}</div>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-1">
                  <Button size="sm" variant="outline" onClick={cancelReassignment}>
                    <X className="h-3 w-3" />
                  </Button>
                  <Button size="sm" onClick={confirmReassignment}>
                    <Check className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Drop Zones for Team Members */}
      {isDragging && (
        <div className="fixed inset-0 bg-black/20 z-50 pointer-events-none">
          <div className="absolute top-4 right-4 bg-white p-4 rounded-lg shadow-lg pointer-events-auto">
            <div className="text-sm font-medium mb-3">Drop on team member:</div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {teamMembers.map((member) => (
                <div
                  key={member.id}
                  className={`
                    p-2 rounded border-2 border-dashed transition-colors cursor-pointer
                    ${hoveredMember === member.id 
                      ? 'border-primary bg-primary/10' 
                      : 'border-gray-300 hover:border-primary/50'
                    }
                  `}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setHoveredMember(member.id);
                  }}
                  onDragLeave={() => setHoveredMember(null)}
                  onDrop={(e) => handleDrop(e, member.id)}
                >
                  <div className="flex items-center space-x-2">
                    <Avatar className="h-6 w-6">
                      <AvatarFallback className="text-xs">
                        {(member.name || 'U').charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="text-sm">
                      <div className="font-medium">{member.name || 'Unknown'}</div>
                      <div className="text-xs text-muted-foreground">{member.email || 'No email'}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default DragDropLeadItem;
