import { cn } from "@/lib/utils";

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'lost' | 'pending';

interface StatusBadgeProps {
  status: LeadStatus;
  className?: string;
}

const statusConfig = {
  new: {
    label: 'New',
    className: 'status-new',
    bgColor: 'bg-blue-100',
    textColor: 'text-blue-800',
  },
  contacted: {
    label: 'Contacted',
    className: 'status-contacted', 
    bgColor: 'bg-orange-100',
    textColor: 'text-orange-800',
  },
  qualified: {
    label: 'Qualified',
    className: 'status-qualified',
    bgColor: 'bg-green-100', 
    textColor: 'text-green-800',
  },
  lost: {
    label: 'Lost',
    className: 'status-lost',
    bgColor: 'bg-red-100',
    textColor: 'text-red-800',
  },
  pending: {
    label: 'Pending Approval',
    className: 'status-pending',
    bgColor: 'bg-purple-100',
    textColor: 'text-purple-800',
  }
};

const StatusBadge = ({ status, className }: StatusBadgeProps) => {
  const config = statusConfig[status];
  
  return (
    <span className={cn("status-badge", config.className, className)}>
      {config.label}
    </span>
  );
};

export default StatusBadge;