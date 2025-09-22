import axios from 'axios';

export interface BasicUser {
  id: string;
  username: string;
  email: string;
  role: 'ADMIN' | 'TEAM_LEAD' | 'EMPLOYEE';
  accessibleLeadCount?: number;
  ownedLeadCount?: number;
  createdLeadCount?: number;
}

export interface UserDetail extends BasicUser {
  Leads: Array<{
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    company?: string | null;
    status?: string | null;
    isApproved?: boolean;
  }>;
  ownedLeads?: Array<{ id: string; firstName?: string | null; lastName?: string | null; status?: string | null }>; 
  accessibleLeads?: Array<{ id: string; firstName?: string | null; lastName?: string | null; status?: string | null }>; 
  ReviewedBy?: Array<{ id: string; rating: number; callDate: string; leadId: string }>; 
  SubmittedBy?: Array<{ id: string; rating: number; callDate: string; leadId: string }>; 
  Notes?: Array<{ id: string; content: string; leadId: string; lead?: { firstName?: string | null; lastName?: string | null; company?: string | null } }>;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
export async function fetchUsers(): Promise<BasicUser[]> {
  const { data } = await axios.get(`${API_URL}/users`);
  return data;
}

export async function fetchUserById(
  userId: string,
  options?: { pageOwned?: number; limitOwned?: number; pageAccessible?: number; limitAccessible?: number; }
): Promise<any> {
  const params = new URLSearchParams();
  if (options?.pageOwned) params.append('pageOwned', String(options.pageOwned));
  if (options?.limitOwned) params.append('limitOwned', String(options.limitOwned));
  if (options?.pageAccessible) params.append('pageAccessible', String(options.pageAccessible));
  if (options?.limitAccessible) params.append('limitAccessible', String(options.limitAccessible));
  const qs = params.toString();
  const { data } = await axios.get(`${API_URL}/users/${userId}${qs ? `?${qs}` : ''}`);
  return data;
}

export async function changeUserPassword(userId: string, newPassword: string): Promise<void> {
  try {
    await axios.put(`${API_URL}/users/${userId}/password`, { password: newPassword });
  } catch (err: any) {
    if (err?.response?.status === 404) {
      await axios.put(`${API_URL}/users/${userId}`, { password: newPassword });
    } else {
      throw err;
    }
  }
}

export async function updateUser(userId: string, payload: { username?: string; email?: string; role?: string; password?: string }): Promise<void> {
  await axios.put(`${API_URL}/users/${userId}`, payload);
}


