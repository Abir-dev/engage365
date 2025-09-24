import { useState, useEffect } from "react";
import { LeadStatus, PrismaLeadStatus } from "@/components/crm/StatusBadge";

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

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
  isApproved?: boolean;
  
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
  accessibleBy?: Array<{
    id: string;
    username: string;
    email: string;
    role: string;
  }>;
  
  // Timestamps
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsData {
  totalLeads: number;
  newLeads: number;
  qualifiedLeads: number;
  contactedLeads: number;
  lostLeads: number;
  pendingLeads: number;
  totalValue: number;
  conversionRate: number;
}

export interface TeamMember {
  id: string;
  name: string;
  username: string;
  email: string;
  role: 'employee' | 'team_lead';
  department: string;
  avatar?: string;
}

// Transform lead data from API to frontend format
const transformLead = (lead: any): Lead => {
  return {
    ...lead,
    name: lead.name || `${lead.firstName || ''} ${lead.lastName || ''}`.trim(),
    firstName: lead.firstName,
    lastName: lead.lastName,
    // Use owner if present, otherwise use createdBy as owner
    owner: lead.owner || (lead.createdBy ? { 
      id: lead.createdBy.id,
      username: lead.createdBy.username,
      email: lead.createdBy.email,
      role: lead.createdBy.role
    } : undefined),
    // Preserve modifiedUser, createdBy, and accessibleBy from API response
    modifiedUser: lead.modifiedUser,
    createdBy: lead.createdBy,
    accessibleBy: lead.accessibleBy
  };
};

// Pagination response interface
export interface PaginationResponse {
  leads: Lead[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    limit: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    nextPage: number | null;
    previousPage: number | null;
  };
  filters: {
    search: string;
    status: string;
    leadType: string;
    owner: string;
    sortBy: string;
    sortOrder: string;
  };
}

// Fetch all leads for admin dashboard with pagination support
export const fetchAllLeads = async (
  page: number = 1, 
  limit: number = 100,
  search: string = '',
  status: string = '',
  leadType: string = '',
  owner: string = '',
  sortBy: string = 'id',
  sortOrder: string = 'desc'
): Promise<PaginationResponse> => {
  try {
    const queryParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      search,
      status,
      leadType,
      owner,
      sortBy,
      sortOrder
    });

    const response = await fetch(`${API_BASE_URL}/leads/all?${queryParams}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch leads: ${response.statusText}`);
    }

    const data = await response.json();
    
    // Transform the leads data
    const transformedLeads = data.leads.map(transformLead);
    
    return {
      leads: transformedLeads,
      pagination: data.pagination,
      filters: data.filters
    };
  } catch (error) {
    console.error('Error fetching all leads:', error);
    throw error;
  }
};

// Fetch leads for team lead and employee dashboards with pagination support
export const fetchLeads = async (
  userId: string,
  page: number = 1,
  limit: number = 100,
  search: string = '',
  status: string = '',
  leadType: string = '',
  owner: string = '',
  sortBy: string = 'id',
  sortOrder: string = 'desc'
): Promise<PaginationResponse> => {
  try {
    // Get token from sessionStorage (primary) or localStorage (fallback)
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    console.log('Debug - Token for leads request:', token ? 'Present' : 'Missing');
    
    const queryParams = new URLSearchParams({
      userId,
      page: page.toString(),
      limit: limit.toString(),
      search,
      status,
      leadType,
      owner,
      sortBy,
      sortOrder
    });
    
    const url = `${API_BASE_URL}/leads?${queryParams}`;
    console.log('Debug - Fetching leads from:', url);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    console.log('Debug - Leads API response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Debug - Leads API error response:', errorText);
      throw new Error(`Failed to fetch leads: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    console.log('Debug - Raw leads API response:', data);
    
    // Transform the leads data
    const transformedLeads = data.leads.map(transformLead);
    console.log('Debug - Transformed leads:', transformedLeads);
    
    return {
      leads: transformedLeads,
      pagination: data.pagination,
      filters: data.filters
    };
  } catch (error) {
    console.error('Error fetching leads:', error);
    throw error;
  }
};

// Fetch analytics data
export const fetchAnalytics = async (userId: string): Promise<AnalyticsData> => {
  try {
    const response = await fetch(`${API_BASE_URL}/leads/analytics?userId=${encodeURIComponent(userId)}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch analytics: ${response.statusText}`);
    }

    const data = await response.json();
    return data.analytics || data;
  } catch (error) {
    console.error('Error fetching analytics:', error);
    throw error;
  }
};

// Fetch team members
export const fetchTeamMembers = async (): Promise<TeamMember[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/users`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch team members: ${response.statusText}`);
    }

    const data = await response.json();
    return data.users || data;
  } catch (error) {
    console.error('Error fetching team members:', error);
    throw error;
  }
};

// Employee Mapping types and services
export interface EmployeeMappingSet {
  id: string;
  adminId: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  admin?: { id: string; username: string; email: string; role: string };
  mappings?: Array<{
    id: string;
    teamLeadId: string;
    employeeId: string;
    teamLead?: { id: string; username: string; email: string; role: string };
    employee?: { id: string; username: string; email: string; role: string };
  }>;
}

export const fetchEmployeeMappingSets = async (): Promise<EmployeeMappingSet[]> => {
  const res = await fetch(`${API_BASE_URL}/employee-mappings`, {
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
  });
  if (!res.ok) throw new Error('Failed to fetch mapping sets');
  return res.json();
};

export const createEmployeeMappingSet = async (adminId: string, name: string): Promise<EmployeeMappingSet> => {
  const res = await fetch(`${API_BASE_URL}/employee-mappings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
    body: JSON.stringify({ adminId, name })
  });
  if (!res.ok) throw new Error('Failed to create mapping set');
  return res.json();
};

export const renameEmployeeMappingSet = async (setId: string, name: string): Promise<EmployeeMappingSet> => {
  const res = await fetch(`${API_BASE_URL}/employee-mappings/${setId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
    body: JSON.stringify({ name })
  });
  if (!res.ok) throw new Error('Failed to rename mapping set');
  return res.json();
};

export const deleteEmployeeMappingSet = async (setId: string): Promise<void> => {
  const res = await fetch(`${API_BASE_URL}/employee-mappings/${setId}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
  });
  if (!res.ok) throw new Error('Failed to delete mapping set');
};

export const addEmployeeMappings = async (setId: string, teamLeadId: string, employeeIds: string[]): Promise<void> => {
  const res = await fetch(`${API_BASE_URL}/employee-mappings/${setId}/mappings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
    body: JSON.stringify({ teamLeadId, employeeIds })
  });
  if (!res.ok) throw new Error('Failed to add employee mappings');
};

export const removeEmployeeMappings = async (setId: string, teamLeadId: string, employeeIds: string[]): Promise<void> => {
  const res = await fetch(`${API_BASE_URL}/employee-mappings/${setId}/mappings`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
    body: JSON.stringify({ teamLeadId, employeeIds })
  });
  if (!res.ok) throw new Error('Failed to remove employee mappings');
};

export const fetchAssignableUsers = async (userId: string): Promise<{ users: Array<{ id: string; username: string; email: string; role: string }>; prioritized: string[] }> => {
  const res = await fetch(`${API_BASE_URL}/employee-mappings/assignable?userId=${encodeURIComponent(userId)}`, {
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
  });
  if (!res.ok) throw new Error('Failed to fetch assignable users');
  return res.json();
};

// Create a new lead
export const createLead = async (leadData: any): Promise<Lead> => {
  try {
    // Get token from sessionStorage (primary) or localStorage (fallback)
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    
    // Send all the new schema fields to the server
    const serverData = {
      // New schema fields
      leadId: leadData.leadId,
      date: leadData.date,
      leadType: leadData.leadType,
      customerName: leadData.customerName,
      contactNumber: leadData.contactNumber,
      alternativeNo: leadData.alternativeNo,
      emailId: leadData.emailId,
      education: leadData.education,
      passOutYear: leadData.passOutYear,
      productOfInterest: leadData.productOfInterest,
      followUpDate: leadData.followUpDate,
      currentStatus: leadData.currentStatus,
      remarks: leadData.remarks,
      leadModifiedBy: leadData.leadModifiedBy,
      
      // Legacy fields for backward compatibility
      firstName: leadData.firstName,
      lastName: leadData.lastName,
      email: leadData.email,
      phone: leadData.phone,
      company: leadData.company,
      source: leadData.source,
      status: leadData.status,
      
      // Required field
      createdById: leadData.createdById
    };

    const response = await fetch(`${API_BASE_URL}/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(serverData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to create lead: ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    return transformLead(data.lead || data);
  } catch (error) {
    console.error('Error creating lead:', error);
    throw error;
  }
};

// Update a lead
export const updateLead = async (leadId: string, updatedData: Partial<Lead>, userId?: string): Promise<Lead> => {
  try {
    let url = `${API_BASE_URL}/leads/${leadId}`;
    if (userId) {
      url += `?userId=${encodeURIComponent(userId)}`;
    }
    
    // Include the current user's ID in the leadModifiedBy field
    console.log('Debug - Data being sent to backend:', JSON.stringify(updatedData, null, 2));
    
    const dataToSend = {
      ...updatedData,
      leadModifiedBy: userId
    };
    
    // Get token from sessionStorage (primary) or localStorage (fallback)
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    
    console.log('Debug - Final payload being sent:', {
      leadId: leadId,
      userId: userId,
      url: url,
      status: dataToSend.status,
      token: token ? 'Present' : 'Missing',
      payload: JSON.stringify(dataToSend, null, 2)
    });
    
    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(dataToSend),
    });

    if (!response.ok) {
      // Try to get the error message from the response
      let errorMessage = response.statusText;
      try {
        const errorData = await response.json();
        console.log('Debug - Backend error response:', JSON.stringify(errorData, null, 2));
        errorMessage = errorData.message || errorData.error || response.statusText;
      } catch (e) {
        console.log('Debug - Could not parse error response as JSON, trying to get text');
        try {
          const errorText = await response.text();
          console.log('Debug - Backend error text:', errorText);
          errorMessage = errorText || response.statusText;
        } catch (textError) {
          console.log('Debug - Could not get error text either');
        }
      }
      
      console.log('Debug - Full error details:', {
        status: response.status,
        statusText: response.statusText,
        url: response.url,
        errorMessage
      });
      
      throw new Error(`Failed to update lead: ${errorMessage}`);
    }

    const data = await response.json();
    return data.lead || data;
  } catch (error) {
    console.error('Error updating lead:', error);
    throw error;
  }
};

// Approve a lead
export const approveLead = async (leadId: string, userId: string): Promise<void> => {
  try {
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    const url = `${API_BASE_URL}/leads/${leadId}/approve?userId=${encodeURIComponent(userId)}`;
    console.log('Approving lead with URL:', url, 'userId:', userId);
    
    const response = await fetch(url, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to approve lead: ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error approving lead:', error);
    throw error;
  }
};

// Reject a lead
export const rejectLead = async (leadId: string): Promise<void> => {
  try {
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    const response = await fetch(`${API_BASE_URL}/leads/${leadId}/reject`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to reject lead: ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error rejecting lead:', error);
    throw error;
  }
};

// Assign leads to team member
export const assignLeads = async (leadIds: string[], assigneeId: string, notes?: string): Promise<void> => {
  try {
    const response = await fetch(`${API_BASE_URL}/leads/assign`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify({ leadIds, assigneeId, notes }),
    });

    if (!response.ok) {
      throw new Error(`Failed to assign leads: ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error assigning leads:', error);
    throw error;
  }
};

// Unassign leads from team member
export const unassignLeads = async (leadIds: string[], unassigneeId: string, notes?: string): Promise<void> => {
  try {
    const response = await fetch(`${API_BASE_URL}/leads/unassign`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify({ leadIds, unassigneeId, notes }),
    });

    if (!response.ok) {
      throw new Error(`Failed to unassign leads: ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error unassigning leads:', error);
    throw error;
  }
};

// Fetch timeline events for leads
export const fetchTimelineEvents = async (userId?: string): Promise<any[]> => {
  try {
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    let url = `${API_BASE_URL}/leads/timeline`;
    if (userId) {
      url += `?userId=${encodeURIComponent(userId)}`;
    }
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch timeline events: ${response.statusText}`);
    }

    const data = await response.json();
    return data.events || data;
  } catch (error) {
    console.error('Error fetching timeline events:', error);
    throw error;
  }
};

// Delete a lead
export const deleteLead = async (leadId: string, userId: string): Promise<void> => {
  try {
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    
    const response = await fetch(`${API_BASE_URL}/leads/${leadId}?userId=${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to delete lead: ${response.statusText} - ${errorText}`);
    }
  } catch (error) {
    console.error('Error deleting lead:', error);
    throw error;
  }
};

// Get detailed team member assignments with lead data
export const fetchTeamMemberAssignments = async (): Promise<Array<{
  id: string;
  name: string;
  username: string;
  email: string;
  role: string;
  leads: Lead[];
  leadCount: number;
  activeLeadCount: number;
  totalValue: number;
  conversionRate: number;
  lastActivity: string;
}>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/users/team-members`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch team member assignments: ${response.statusText}`);
    }

    const data = await response.json();
    return data.teamMembers || data;
  } catch (error) {
    console.error('Error fetching team member assignments:', error);
    throw error;
  }
};

// Get workload analytics for all team members
export const fetchWorkloadAnalytics = async (): Promise<{
  teamStats: {
    totalMembers: number;
    totalLeads: number;
    averageLeadsPerMember: number;
    overloadedMembers: number;
    underutilizedMembers: number;
  };
  memberMetrics: Array<{
    memberId: string;
    name: string;
    totalLeads: number;
    activeLeads: number;
    overdueTasks: number;
    conversionRate: number;
    avgResponseTime: number;
    workloadScore: number;
    capacity: number;
    efficiency: number;
  }>;
  recommendations: Array<{
    type: 'reassign' | 'balance' | 'urgent';
    priority: 'high' | 'medium' | 'low';
    description: string;
    suggestion: string;
  }>;
}> => {
  try {
    const response = await fetch(`${API_BASE_URL}/leads/analytics/workload`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch workload analytics: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching workload analytics:', error);
    throw error;
  }
};

// Bulk reassign leads with automated balancing
export const autoBalanceLeads = async (settings?: {
  maxLeadsPerMember?: number;
  balanceMode?: 'even' | 'capacity' | 'performance';
  respectTeamLead?: boolean;
  prioritizeHighValue?: boolean;
}): Promise<{
  reassignments: Array<{
    leadId: string;
    fromUserId: string;
    toUserId: string;
    reason: string;
  }>;
  summary: {
    totalReassigned: number;
    membersBalanced: number;
    avgImprovement: number;
  };
}> => {
  try {
    const response = await fetch(`${API_BASE_URL}/leads/auto-balance`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify(settings || {}),
    });

    if (!response.ok) {
      throw new Error(`Failed to auto-balance leads: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error auto-balancing leads:', error);
    throw error;
  }
};

// Get lead assignment history and audit trail
export const fetchAssignmentHistory = async (leadId?: string, userId?: string): Promise<Array<{
  id: string;
  leadId: string;
  fromUserId: string | null;
  toUserId: string;
  assignedAt: string;
  assignedBy: string;
  reason: string;
  lead: {
    customerName: string;
    status: string;
  };
  fromUser: {
    name: string;
    email: string;
  } | null;
  toUser: {
    name: string;
    email: string;
  };
  assignedByUser: {
    name: string;
    email: string;
  };
}>> => {
  try {
    let url = `${API_BASE_URL}/leads/assignment-history`;
    const params = new URLSearchParams();
    
    if (leadId) params.append('leadId', leadId);
    if (userId) params.append('userId', userId);
    
    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch assignment history: ${response.statusText}`);
    }

    const data = await response.json();
    return data.history || data;
  } catch (error) {
    console.error('Error fetching assignment history:', error);
    throw error;
  }
};

// Export lead assignment data
export const exportLeadAssignments = async (format: 'csv' | 'xlsx' | 'json' = 'csv'): Promise<Blob> => {
  try {
    const response = await fetch(`${API_BASE_URL}/leads/export/assignments?format=${format}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to export assignments: ${response.statusText}`);
    }

    return await response.blob();
  } catch (error) {
    console.error('Error exporting lead assignments:', error);
    throw error;
  }
};

// Set up real-time updates using polling (can be replaced with WebSocket later)
export const useRealtimeLeads = (
  userId: string, 
  page: number = 1,
  limit: number = 100,
  search: string = '',
  status: string = '',
  leadType: string = '',
  sortBy: string = 'id',
  sortOrder: string = 'desc',
  intervalMs: number = 30000
) => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [pagination, setPagination] = useState<PaginationResponse['pagination'] | null>(null);
  const [filters, setFilters] = useState<PaginationResponse['filters'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const data = await fetchLeads(userId, page, limit, search, status, leadType, sortBy, sortOrder);
      setLeads(data.leads);
      setPagination(data.pagination);
      setFilters(data.filters);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch leads');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    
    const interval = setInterval(fetchData, intervalMs);
    return () => clearInterval(interval);
  }, [userId, page, limit, search, status, leadType, sortBy, sortOrder, intervalMs]);

  return { 
    leads, 
    pagination, 
    filters, 
    isLoading, 
    error, 
    refetch: fetchData 
  };
};