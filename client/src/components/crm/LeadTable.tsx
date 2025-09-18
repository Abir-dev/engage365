import { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import StatusBadge, { LeadStatus, PrismaLeadStatus } from "./StatusBadge";
import { Lead } from "@/services/leadsService";
import {
  Search,
  Filter,
  Users,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface LeadTableProps {
  leads: Lead[];
  onViewDetails?: (lead: Lead) => void;
  onEdit?: (lead: Lead) => void;
  onDelete?: (lead: Lead) => void;
  showBulkActions?: boolean;
  userRole?: "admin" | "team_lead" | "employee";
  selectedLeads?: string[];
  onSelectMultiple?: (leadIds: string[]) => void;
  onSelectLead?: (lead: Lead) => void;
  selectedLead?: Lead | null;
  teamMembers?: Array<{
    username: string; id: string; name: string; role: string 
}>;
}

const LeadTable = ({
  leads,
  onViewDetails,
  onEdit,
  onDelete,
  showBulkActions = false,
  userRole = "employee",
  selectedLeads = [],
  onSelectMultiple,
  onSelectLead,
  selectedLead,
  teamMembers = [],
}: LeadTableProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<LeadStatus | PrismaLeadStatus | "all">("all");
  const [ownerFilter, setOwnerFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<keyof Lead>("updatedAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update current time every minute for real-time display
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  const filteredLeads = leads
    .filter((lead) => {
      const matchesSearch =
        (
          lead.customerName?.toLowerCase() ||
          lead.name?.toLowerCase() ||
          ""
        ).includes(searchTerm.toLowerCase()) ||
        (
          lead.emailId?.toLowerCase() ||
          // lead.email?.toLowerCase() ||
          ""
        ).includes(searchTerm.toLowerCase()) ||
        (
          lead.contactNumber?.toLowerCase() ||
          lead.phone?.toLowerCase() ||
          ""
        ).includes(searchTerm.toLowerCase()) ||
        (lead.leadId?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
        (lead.leadType?.toLowerCase() || "").includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "all" ||
        lead.currentStatus === statusFilter ||
        lead.status === statusFilter;

      const matchesOwner = 
        ownerFilter === "all" ||
        (ownerFilter === "unassigned" && !lead.owner) ||
        (ownerFilter !== "unassigned" && 
          (typeof lead.owner === "object" && lead.owner?.id === ownerFilter) ||
          (typeof lead.owner === "string" && lead.owner === ownerFilter));

      return matchesSearch && matchesStatus && matchesOwner;
    })
    .sort((a, b) => {
      const aValue = a[sortBy];
      const bValue = b[sortBy];

      if (sortOrder === "asc") {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      onSelectMultiple?.(filteredLeads.map((lead) => lead.id));
    } else {
      onSelectMultiple?.([]);
    }
  };

  const handleSelectLead = (leadId: string, checked: boolean) => {
    if (checked) {
      onSelectMultiple?.([...selectedLeads, leadId]);
    } else {
      onSelectMultiple?.(selectedLeads.filter((id) => id !== leadId));
    }
    // Find the lead and pass it to onSelectLead
    const lead = leads.find((l) => l.id === leadId);
    if (lead && onSelectLead) {
      onSelectLead(lead);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getRelativeTime = (dateString: string) => {
    const updatedDate = new Date(dateString);
    const diffInMinutes = Math.floor(
      (currentTime.getTime() - updatedDate.getTime()) / (1000 * 60)
    );

    if (diffInMinutes < 1) {
      return "Just now";
    } else if (diffInMinutes < 60) {
      return `${diffInMinutes}m ago`;
    } else if (diffInMinutes < 1440) {
      // Less than 24 hours
      const hours = Math.floor(diffInMinutes / 60);
      return `${hours}h ago`;
    } else {
      const days = Math.floor(diffInMinutes / 1440);
      return `${days}d ago`;
    }
  };

  const allSelected =
    filteredLeads.length > 0 && selectedLeads.length === filteredLeads.length;
  const someSelected =
    selectedLeads.length > 0 && selectedLeads.length < filteredLeads.length;

  return (
    <div className="space-y-4">
      {/* Filters and Search */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-1 items-center space-x-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search leads..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(value: LeadStatus | PrismaLeadStatus | "all") =>
              setStatusFilter(value)
            }
          >
            <SelectTrigger className="w-[140px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="FRESH_LEAD">Fresh Lead</SelectItem>
              <SelectItem value="NEW">New</SelectItem>
              <SelectItem value="CALL_AGAIN">Call Again</SelectItem>
              <SelectItem value="LATER">Later</SelectItem>
              <SelectItem value="NOT_ATTENDED">Not Attended</SelectItem>
              <SelectItem value="ALREADY_CONTACTED">Already Contacted</SelectItem>
              <SelectItem value="ATTENDED">Attended</SelectItem>
              <SelectItem value="IN_PIPELINE">In Pipeline</SelectItem>
              <SelectItem value="PROMISED_TO_PAY">Promised to Pay</SelectItem>
              <SelectItem value="CLOSED">Closed</SelectItem>
              <SelectItem value="DO_NOT_PICKUP">Do Not Pickup</SelectItem>
              <SelectItem value="NOT_INTERESTED">Not Interested</SelectItem>
            </SelectContent>
          </Select>

          {(userRole === "admin" || userRole === "team_lead") && teamMembers.length > 0 && (
            <Select
              value={ownerFilter}
              onValueChange={(value: string) => setOwnerFilter(value)}
            >
              <SelectTrigger className="w-[160px]">
                <Users className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Owners</SelectItem>
                {/* <SelectItem value="unassigned">Unassigned</SelectItem> */}
                {teamMembers.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.username}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {showBulkActions && selectedLeads.length > 0 && (
          <div className="flex items-center space-x-2">
            <Badge variant="secondary" className="px-3">
              {selectedLeads.length} selected
            </Badge>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              {showBulkActions && (
                <TableHead className="w-12">
                  <Checkbox
                    checked={allSelected || someSelected ? true : false}
                    onCheckedChange={handleSelectAll}
                  />
                </TableHead>
              )}
              <TableHead>Lead</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Lead Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Follow-up</TableHead>
              <TableHead className="w-12"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLeads.map((lead) => (
              <TableRow
                key={lead.id}
                className={`crm-table-row ${
                  selectedLead?.id === lead.id
                    ? "bg-primary/10 border-primary/20"
                    : ""
                }`}
                onClick={() =>
                  onSelectLead ? onSelectLead(lead) : onViewDetails?.(lead)
                }
              >
                {showBulkActions && (
                  <TableCell>
                    <Checkbox
                      checked={selectedLeads.includes(lead.id)}
                      onClick={(e) => e.stopPropagation()}
                      onCheckedChange={(checked) =>
                        handleSelectLead(lead.id, checked as boolean)
                      }
                    />
                  </TableCell>
                )}
                <TableCell>
                  <div className="space-y-1">
                    <div className="font-medium text-foreground">
                      {lead.customerName || lead.name}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {lead.leadId || "—"}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="font-medium">
                  {lead.emailId  || "—"}
                </TableCell>
                <TableCell className="font-medium">
                  {lead.contactNumber || lead.phone || "—"}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {lead.leadType || "—"}
                </TableCell>
                <TableCell>
                  <StatusBadge status={lead.currentStatus || lead.status} />
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {lead.owner ? (
                    <div className="flex items-center space-x-1">
                      <Users className="h-3 w-3" />
                      <span>
                        {typeof lead.owner === "object" && lead.owner !== null
                          ? lead.owner.username
                          : typeof lead.owner === "string"
                          ? lead.owner
                          : "—"}
                      </span>
                    </div>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  <div className="space-y-1">
                    <div>
                      {lead.followUpDate ? formatDate(lead.followUpDate) : "—"}
                    </div>
                    {lead.updatedAt && (
                      <div className="text-xs text-primary font-medium">
                        {getRelativeTime(lead.updatedAt)}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-popover">
                      <DropdownMenuItem onClick={() => onViewDetails?.(lead)}>
                        <Eye className="mr-2 h-4 w-4" />
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={(e) => {
                          e.stopPropagation();
                          onEdit?.(lead);
                        }}
                      >
                        <Edit className="mr-2 h-4 w-4" />
                        Edit Lead
                      </DropdownMenuItem>
                      {userRole === "admin" && (
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete?.(lead);
                          }}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete Lead
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {filteredLeads.length === 0 && (
        <div className="text-center py-12">
          <div className="text-muted-foreground">
            {searchTerm || statusFilter !== "all" || ownerFilter !== "all"
              ? "No leads match your current filters"
              : "No leads found"}
          </div>
        </div>
      )}
    </div>
  );
};

export default LeadTable;
