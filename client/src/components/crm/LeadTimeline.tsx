import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RefreshCw, User, Building2, Mail, Phone, Calendar, Clock, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { Lead } from "./LeadCard";
import StatusBadge from "./StatusBadge";
import RefreshButton from "../common/RefreshButton";

interface TimelineEvent {
  id: string;
  type: 'created' | 'updated' | 'assigned' | 'status_changed' | 'approved' | 'rejected';
  lead: Lead;
  user: {
    id: string;
    name: string;
    role: string;
  };
  timestamp: string;
  description: string;
  previousValue?: string;
  newValue?: string;
}

interface LeadTimelineProps {
  leads: Lead[];
  refreshLeads?: () => Promise<void>;
  className?: string;
  maxEvents?: number;
  showRefreshButton?: boolean;
}

const LeadTimeline = ({ 
  leads, 
  refreshLeads, 
  className = "",
  maxEvents = 50,
  showRefreshButton = true 
}: LeadTimelineProps) => {
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // Generate timeline events from leads data
  const generateTimelineEvents = (leadsData: Lead[]): TimelineEvent[] => {
    const events: TimelineEvent[] = [];
    
    leadsData.forEach(lead => {
      const commonUser = {
        id: typeof lead.owner === 'string' ? 'unknown' : lead.owner?.id || 'unknown',
        name: typeof lead.owner === 'string' ? (lead.owner || 'Unknown User') : lead.owner?.username || 'Unknown User',
        role: typeof lead.owner === 'string' ? 'employee' : lead.owner?.role || 'employee'
      };

      // Lead creation event
      events.push({
        id: `created-${lead.id}`,
        type: 'created',
        lead,
        user: commonUser,
        timestamp: lead.createdAt,
        description: `Lead created${lead.company ? ` for ${lead.company}` : ''}`
      });

      // Single post-creation event with priority: assigned > status_changed > updated
      const createdByName = (lead as any)?.createdBy?.username as string | undefined;
      const ownerName = typeof lead.owner === 'string' ? lead.owner : lead.owner?.username;
      const isAssignedToDifferentUser = !!ownerName && !!createdByName && ownerName !== createdByName;

      if (isAssignedToDifferentUser) {
        events.push({
          id: `assigned-${lead.id}`,
          type: 'assigned',
          lead,
          user: commonUser,
          timestamp: lead.updatedAt,
          description: `Lead assigned to ${ownerName}`
        });
      } else if (lead.status !== 'NEW' && lead.status !== 'new') {
        events.push({
          id: `status-${lead.id}`,
          type: 'status_changed',
          lead,
          user: commonUser,
          timestamp: lead.updatedAt,
          description: `Status changed to ${lead.status}`,
          newValue: lead.status as any
        });
      } else if (lead.updatedAt !== lead.createdAt) {
        events.push({
          id: `updated-${lead.id}`,
          type: 'updated',
          lead,
          user: commonUser,
          timestamp: lead.updatedAt,
          description: `Lead updated`
        });
      }
    });

    // Sort events by timestamp (newest first)
    return events
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, maxEvents);
  };

  // Refresh timeline data
  const handleRefresh = async () => {
    if (!refreshLeads) return;
    
    setIsRefreshing(true);
    try {
      await refreshLeads();
      setLastRefresh(new Date());
    } catch (error) {
      console.error('Error refreshing timeline:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Update timeline events when leads change
  useEffect(() => {
    const events = generateTimelineEvents(leads);
    setTimelineEvents(events);
  }, [leads, maxEvents]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (!refreshLeads) return;
    
    const interval = setInterval(() => {
      handleRefresh();
    }, 30000);

    return () => clearInterval(interval);
  }, [refreshLeads]);

  const getEventIcon = (type: TimelineEvent['type']) => {
    switch (type) {
      case 'created':
        return <User className="h-4 w-4 text-primary" />;
      case 'updated':
        return <RefreshCw className="h-4 w-4 text-blue-500" />;
      case 'assigned':
        return <Building2 className="h-4 w-4 text-orange-500" />;
      case 'status_changed':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case 'approved':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'rejected':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getEventColor = (type: TimelineEvent['type']) => {
    switch (type) {
      case 'created':
        return 'bg-primary/10 border-primary/20';
      case 'updated':
        return 'bg-blue-50 border-blue-200';
      case 'assigned':
        return 'bg-orange-50 border-orange-200';
      case 'status_changed':
        return 'bg-yellow-50 border-yellow-200';
      case 'approved':
        return 'bg-green-50 border-green-200';
      case 'rejected':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    if (diffInMinutes < 10080) return `${Math.floor(diffInMinutes / 1440)}d ago`;
    
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  return (
    <Card className={`crm-card ${className}`}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center">
            <Clock className="h-5 w-5 mr-2 text-primary" />
            Lead Timeline
          </CardTitle>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-muted-foreground">
              Last updated: {formatTimestamp(lastRefresh.toISOString())}
            </span>
            {showRefreshButton && (
              // <Button
              //   variant="outline"
              //   size="sm"
              //   onClick={handleRefresh}
              //   disabled={isRefreshing}
              //   className="h-8 w-8 p-0"
              // >
              //   <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              // </Button>

              <RefreshButton />
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-96">
          {timelineEvents.length > 0 ? (
            <div className="space-y-4">
              {timelineEvents.map((event, index) => (
                <div key={event.id} className="flex items-start space-x-3">
                  {/* Timeline line */}
                  <div className="flex flex-col items-center">
                    <div className={`p-2 rounded-full border ${getEventColor(event.type)}`}>
                      {getEventIcon(event.type)}
                    </div>
                    {index < timelineEvents.length - 1 && (
                      <div className="w-px h-8 bg-border mt-2" />
                    )}
                  </div>

                  {/* Event content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Avatar className="h-6 w-6">
                          <AvatarFallback className="text-xs">
                            {getInitials(event.user.name)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium">{event.user.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {event.user.role}
                        </Badge>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formatTimestamp(event.timestamp)}
                      </span>
                    </div>
                    
                    <p className="text-sm text-muted-foreground mt-1">
                      {event.description}
                    </p>
                    
                    {/* Lead details */}
                    <div className="mt-2 p-3 bg-muted/30 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-sm">
                            {event.lead.name || `${event.lead.firstName} ${event.lead.lastName}`.trim()}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {event.lead.company}
                          </div>
                        </div>
                        <StatusBadge status={event.lead.status} />
                      </div>
                      
                      <div className="flex items-center space-x-4 mt-2 text-xs text-muted-foreground">
                        <div className="flex items-center space-x-1">
                          <Mail className="h-3 w-3" />
                          <span>{event.lead.email}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Phone className="h-3 w-3" />
                          <span>{event.lead.phone}</span>
                        </div>
                      </div>
                    </div>

                    {/* Value change indicator */}
                    {event.previousValue && event.newValue && (
                      <div className="mt-2 text-xs">
                        <span className="text-muted-foreground">Changed from </span>
                        <Badge variant="outline" className="text-xs">
                          {event.previousValue}
                        </Badge>
                        <span className="text-muted-foreground mx-2">to</span>
                        <Badge variant="outline" className="text-xs">
                          {event.newValue}
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No timeline events available</p>
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default LeadTimeline;
