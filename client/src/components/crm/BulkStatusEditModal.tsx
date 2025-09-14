import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Lead } from "@/services/leadsService";
import { PrismaLeadStatus } from "./StatusBadge";

interface BulkStatusEditModalProps {
  leads: Lead[];
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus: (leadIds: string[], newStatus: PrismaLeadStatus) => Promise<void>;
  userRole: "admin" | "employee" | "teamlead";
  isSubmitting?: boolean;
}

const statusOptions: { value: PrismaLeadStatus; label: string }[] = [
  { value: "NEW", label: "New Lead" },
  { value: "FRESH_LEAD", label: "Fresh Lead" },
  { value: "CALL_AGAIN", label: "Call Again" },
  { value: "LATER", label: "Follow Up Later" },
  { value: "NOT_ATTENDED", label: "Not Attended" },
  { value: "ALREADY_CONTACTED", label: "Already Contacted" },
  { value: "ATTENDED", label: "Attended" },
  { value: "IN_PIPELINE", label: "In Pipeline" },
  { value: "DO_NOT_PICKUP", label: "Do Not Pickup" },
  { value: "PROMISED_TO_PAY", label: "Promised to Pay" },
  { value: "CLOSED", label: "Closed" },
  { value: "NOT_INTERESTED", label: "Not Interested" },
];

const BulkStatusEditModal = ({
  leads,
  isOpen,
  onClose,
  onUpdateStatus,
  userRole,
  isSubmitting = false,
}: BulkStatusEditModalProps) => {
  const [selectedStatus, setSelectedStatus] = useState<PrismaLeadStatus | "">("");

  const handleSubmit = async () => {
    if (!selectedStatus || leads.length === 0) {
      return;
    }

    try {
      const leadIds = leads.map((lead) => lead.id);
      await onUpdateStatus(leadIds, selectedStatus);
      setSelectedStatus("");
      onClose();
    } catch (error) {
      console.error("Error updating lead statuses:", error);
    }
  };

  const handleClose = () => {
    setSelectedStatus("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Update Status for Multiple Leads</DialogTitle>
          <DialogDescription>
            Select a new status to apply to {leads.length} selected lead{leads.length > 1 ? 's' : ''}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">New Status</label>
            <Select value={selectedStatus} onValueChange={(value) => setSelectedStatus(value as PrismaLeadStatus)}>
              <SelectTrigger>
                <SelectValue placeholder="Select a status" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Selected Leads</label>
            <div className="max-h-32 overflow-y-auto border rounded-md p-2 bg-muted/30">
              {leads.map((lead) => (
                <div key={lead.id} className="text-sm text-muted-foreground py-1">
                  {lead.customerName || lead.name}
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={!selectedStatus || isSubmitting}
            className="gradient-primary text-white"
          >
            {isSubmitting ? "Updating..." : `Update ${leads.length} Lead${leads.length > 1 ? 's' : ''}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default BulkStatusEditModal;
