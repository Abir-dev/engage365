import { Lead } from "@/components/crm/LeadCard";

// Mock data for the CRM system
export const mockLeads: Lead[] = [
  {
    id: "1",
    name: "Sarah Johnson",
    email: "sarah.johnson@techcorp.com",
    phone: "+1 (555) 123-4567",
    company: "TechCorp Solutions",
    status: "qualified",
    owner: {
      id: "tl-1",
      username: "John Smith",
      email: "john@leadflow.com",
      role: "team_lead"
    },
    createdAt: "2024-01-15T10:30:00Z",
    updatedAt: "2024-01-20T14:45:00Z",
    source: "Website Form",
    value: 25000,
    priority: "high",
    notes: "Very interested in our enterprise solution. Ready to move forward with implementation."
  },
  {
    id: "2", 
    name: "Michael Chen",
    email: "m.chen@innovatetech.com",
    phone: "+1 (555) 234-5678",
    company: "InnovateTech Inc",
    status: "contacted",
    owner: {
      id: "emp-1",
      username: "Emily Davis",
      email: "emily@leadflow.com",
      role: "employee"
    },
    createdAt: "2024-01-18T09:15:00Z",
    updatedAt: "2024-01-19T16:20:00Z",
    source: "LinkedIn",
    value: 45000,
    priority: "medium",
    notes: "Initial contact made. Scheduled follow-up call for next week."
  },
  {
    id: "3",
    name: "Jessica Rodriguez",  
    email: "jessica@startupxyz.com",
    phone: "+1 (555) 345-6789",
    company: "StartupXYZ",
    status: "new",
    createdAt: "2024-01-22T11:00:00Z",
    updatedAt: "2024-01-22T11:00:00Z",
    source: "Referral",
    value: 15000,
    priority: "low",
    notes: "New startup looking for affordable CRM solution."
  },
  {
    id: "4",
    name: "David Thompson",
    email: "dthompson@megacorp.com", 
    phone: "+1 (555) 456-7890",
    company: "MegaCorp Industries",
    status: "lost",
    owner: {
      id: "tl-1",
      username: "John Smith",
      email: "john@leadflow.com",
      role: "team_lead"
    },
    createdAt: "2024-01-10T08:30:00Z",
    updatedAt: "2024-01-25T10:15:00Z",
    source: "Cold Call",
    value: 75000,
    priority: "high",
    notes: "Went with competitor solution. Budget concerns were the main factor."
  },
  {
    id: "5",
    name: "Amanda White",
    email: "awhite@retailplus.com",
    phone: "+1 (555) 567-8901", 
    company: "RetailPlus Chain",
    status: "pending",
    createdAt: "2024-01-23T13:45:00Z",
    updatedAt: "2024-01-23T13:45:00Z",
    source: "Trade Show",
    value: 30000,
    priority: "medium",
    notes: "Submitted by employee, pending admin approval."
  },
  {
    id: "6",
    name: "Robert Kim",
    email: "rkim@healthtech.com",
    phone: "+1 (555) 678-9012",
    company: "HealthTech Systems", 
    status: "contacted",
    owner: {
      id: "emp-1",
      username: "Emily Davis",
      email: "emily@leadflow.com",
      role: "employee"
    },
    createdAt: "2024-01-19T15:20:00Z",
    updatedAt: "2024-01-24T09:30:00Z",
    source: "Website Form",
    value: 55000,
    priority: "high",
    notes: "Very responsive. Interested in HIPAA-compliant features."
  },
  {
    id: "7",
    name: "Lisa Garcia",
    email: "lgarcia@edutech.org",
    phone: "+1 (555) 789-0123",
    company: "EduTech Foundation",
    status: "qualified",
    owner: {
      id: "tl-1",
      username: "John Smith",
      email: "john@leadflow.com",
      role: "team_lead"
    }, 
    createdAt: "2024-01-16T12:10:00Z",
    updatedAt: "2024-01-21T17:00:00Z",
    source: "Email Campaign",
    value: 20000,
    priority: "medium",
    notes: "Non-profit organization. Discussed special pricing options."
  },
  {
    id: "8",
    name: "Thomas Anderson",
    email: "tanderson@financeplus.com",
    phone: "+1 (555) 890-1234",  
    company: "FinancePlus Group",
    status: "new",
    createdAt: "2024-01-24T16:30:00Z",
    updatedAt: "2024-01-24T16:30:00Z",
    source: "Google Ads",
    value: 40000,
    priority: "high",
    notes: "Large financial services company. Needs integration with existing systems."
  }
];

export const mockUsers = [
  {
    id: "admin-1",
    name: "Alex Johnson",
    username: "Alex Johnson",
    email: "alex@leadflow.com",
    role: "admin" as const,
    department: "Management",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=alex"
  },
  {
    id: "tl-1", 
    name: "John Smith",
    username: "John Smith",
    email: "john@leadflow.com",
    role: "team_lead" as const,
    department: "Sales Team A",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=john"
  },
  {
    id: "emp-1",
    name: "Emily Davis", 
    username: "Emily Davis",
    email: "emily@leadflow.com",
    role: "employee" as const,
    department: "Sales",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=emily"
  }
];

export const mockAnalytics = {
  totalLeads: mockLeads.length,
  newLeads: mockLeads.filter(l => l.status === 'new').length,
  qualifiedLeads: mockLeads.filter(l => l.status === 'qualified').length,
  contactedLeads: mockLeads.filter(l => l.status === 'contacted').length,
  lostLeads: mockLeads.filter(l => l.status === 'lost').length,
  pendingLeads: mockLeads.filter(l => l.status === 'pending').length,
  totalValue: mockLeads.reduce((sum, lead) => sum + (lead.value || 0), 0),
  conversionRate: Math.round((mockLeads.filter(l => l.status === 'qualified').length / mockLeads.length) * 100)
};