import { LeadStatus, PrismaLeadStatus } from "@/components/crm/StatusBadge";

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export interface Lead {
  id: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone: string;
  company: string;
  status: LeadStatus | PrismaLeadStatus;
  createdAt: string;
  updatedAt: string;
  source: string;
  value?: number;
  priority?: 'low' | 'medium' | 'high';
  notes?: string;
  owner?: string;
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
    } : undefined)
  };
};

// Fetch all leads for admin dashboard
export const fetchAllLeads = async (): Promise<Lead[]> => {
  try {
    // Get token from sessionStorage (primary) or localStorage (fallback)
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    
    const response = await fetch(`${API_BASE_URL}/leads/all`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch leads: ${response.statusText}`);
    }

    const data = await response.json();
    const rawLeads = data.leads || data;
    return rawLeads.map(transformLead);
  } catch (error) {
    console.error('Error fetching all leads:', error);
    throw error;
  }
};

// Fetch leads for team lead and employee dashboards
export const fetchLeads = async (userId: string): Promise<Lead[]> => {
  try {
    // Get token from sessionStorage (primary) or localStorage (fallback)
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    console.log('Debug - Token for leads request:', token ? 'Present' : 'Missing');
    
    const url = `${API_BASE_URL}/leads?userId=${encodeURIComponent(userId)}`;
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
    const rawLeads = data.leads || data;
    const transformedLeads = rawLeads.map(transformLead);
    console.log('Debug - Transformed leads:', transformedLeads);
    return transformedLeads;
  } catch (error) {
    console.error('Error fetching leads:', error);
    throw error;
  }
};

// Fetch analytics data
export const fetchAnalytics = async (userId: string): Promise<AnalyticsData> => {
  try {
    // Get token from sessionStorage (primary) or localStorage (fallback)
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    
    const response = await fetch(`${API_BASE_URL}/leads/analytics?userId=${encodeURIComponent(userId)}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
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
    // Get token from sessionStorage (primary) or localStorage (fallback)
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    
    const response = await fetch(`${API_BASE_URL}/users`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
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

// Create a new lead
export const createLead = async (leadData: any): Promise<Lead> => {
  try {
    // Get token from sessionStorage (primary) or localStorage (fallback)
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    
    // Ensure we only send the fields the server expects
    const serverData = {
      firstName: leadData.firstName,
      lastName: leadData.lastName,
      email: leadData.email,
      phone: leadData.phone,
      company: leadData.company,
      source: leadData.source,
      status: leadData.status,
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
    return data.lead || data;
  } catch (error) {
    console.error('Error creating lead:', error);
    throw error;
  }
};

// Update a lead
export const updateLead = async (leadId: string, updatedData: Partial<Lead>, userId?: string): Promise<Lead> => {
  try {
    // Get token from sessionStorage (primary) or localStorage (fallback)
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    console.log('Debug - Token for update lead request:', token ? 'Present' : 'Missing');
    
    let url = `${API_BASE_URL}/leads/${leadId}`;
    if (userId) {
      url += `?userId=${encodeURIComponent(userId)}`;
    }
    
    console.log('Debug - Updating lead at:', url);
    console.log('Debug - Update data:', updatedData);
    
    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(updatedData),
    });

    console.log('Debug - Update lead response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Debug - Update lead error response:', errorText);
      throw new Error(`Failed to update lead: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    console.log('Debug - Update lead response data:', data);
    return data.lead || data;
  } catch (error) {
    console.error('Error updating lead:', error);
    throw error;
  }
};

// Approve a lead
export const approveLead = async (leadId: string): Promise<void> => {
  try {
    // Get token from sessionStorage (primary) or localStorage (fallback)
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    
    const response = await fetch(`${API_BASE_URL}/leads/${leadId}/approve`, {
      method: 'PUT',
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
    // Get token from sessionStorage (primary) or localStorage (fallback)
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    
    const response = await fetch(`${API_BASE_URL}/leads/${leadId}/reject`, {
      method: 'PUT',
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
    // Get token from sessionStorage (primary) or localStorage (fallback)
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    
    const response = await fetch(`${API_BASE_URL}/leads/assign`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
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
