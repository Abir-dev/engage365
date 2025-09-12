import { cn } from "@/lib/utils";

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'lost' | 'pending';

// Prisma LeadStatus enum from schema
export type PrismaLeadStatus = 
  | 'CALL_AGAIN' 
  | 'LATER' 
  | 'NOT_ATTENDED'
  | 'ALREADY_CONTACTED' 
  | 'ATTENDED' 
  | 'IN_PIPELINE'
  | 'DO_NOT_PICKUP' 
  | 'PROMISED_TO_PAY' 
  | 'CLOSED' 
  | 'NEW'
  | 'FRESH_LEAD'
  | 'NOT_INTERESTED';

interface StatusBadgeProps {
  status: LeadStatus | PrismaLeadStatus;
  className?: string;
}

const statusConfig = {
  // Old LeadStatus values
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
  },
  
  // New PrismaLeadStatus values
  NEW: {
    label: 'New Lead',
    className: 'status-new-lead',
    bgColor: 'bg-blue-100',
    textColor: 'text-blue-800',
  },
  CALL_AGAIN: {
    label: 'Call Again',
    className: 'status-call-again',
    bgColor: 'bg-yellow-100',
    textColor: 'text-yellow-800',
  },
  LATER: {
    label: 'Follow Up Later',
    className: 'status-later',
    bgColor: 'bg-indigo-100',
    textColor: 'text-indigo-800',
  },
  NOT_ATTENDED: {
    label: 'Not Attended',
    className: 'status-not-attended',
    bgColor: 'bg-gray-100',
    textColor: 'text-gray-800',
  },
  ALREADY_CONTACTED: {
    label: 'Already Contacted',
    className: 'status-already-contacted',
    bgColor: 'bg-orange-100',
    textColor: 'text-orange-800',
  },
  ATTENDED: {
    label: 'Attended',
    className: 'status-attended',
    bgColor: 'bg-green-100',
    textColor: 'text-green-800',
  },
  IN_PIPELINE: {
    label: 'In Pipeline',
    className: 'status-in-pipeline',
    bgColor: 'bg-cyan-100',
    textColor: 'text-cyan-800',
  },
  DO_NOT_PICKUP: {
    label: 'Do Not Pickup',
    className: 'status-do-not-pickup',
    bgColor: 'bg-red-100',
    textColor: 'text-red-800',
  },
  PROMISED_TO_PAY: {
    label: 'Promised to Pay',
    className: 'status-promised-to-pay',
    bgColor: 'bg-emerald-100',
    textColor: 'text-emerald-800',
  },
  CLOSED: {
    label: 'Closed',
    className: 'status-closed',
    bgColor: 'bg-slate-100',
    textColor: 'text-slate-800',
  },
  FRESH_LEAD: {
    label: 'Fresh Lead',
    className: 'status-fresh-lead',
    bgColor: 'bg-emerald-100',
    textColor: 'text-emerald-800',
  },
  NOT_INTERESTED: {
    label: 'Not Interested',
    className: 'status-not-interested',
    bgColor: 'bg-rose-100',
    textColor: 'text-rose-800',
  }
} as const;

const StatusBadge = ({ status, className }: StatusBadgeProps) => {
  const config = statusConfig[status as keyof typeof statusConfig];
  
  // Fallback for unknown status values
  if (!config) {
    return (
      <span className={cn("status-badge bg-gray-100 text-gray-800", className)}>
        {status}
      </span>
    );
  }
  
  return (
    <span 
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
        config.bgColor,
        config.textColor,
        config.className,
        className
      )}
    >
      {config.label}
    </span>
  );
};

export default StatusBadge;