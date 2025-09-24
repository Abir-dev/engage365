const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export const listEmailTemplates = async (): Promise<EmailTemplate[]> => {
  const response = await fetch(`${API_BASE_URL}/email-templates`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    }
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch templates: ${response.statusText}`);
  }
  return await response.json();
};

export const getEmailTemplate = async (id: string): Promise<EmailTemplate> => {
  const response = await fetch(`${API_BASE_URL}/email-templates/${id}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    }
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch template: ${response.statusText}`);
  }
  return await response.json();
};

export const createEmailTemplate = async (data: { name: string; subject: string; content: string; }): Promise<EmailTemplate> => {
  const response = await fetch(`${API_BASE_URL}/email-templates`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data)
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Failed to create template: ${response.statusText} - ${text}`);
  }
  return await response.json();
};

export const updateEmailTemplate = async (id: string, data: Partial<{ name: string; subject: string; content: string; }>): Promise<EmailTemplate> => {
  const response = await fetch(`${API_BASE_URL}/email-templates/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data)
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Failed to update template: ${response.statusText} - ${text}`);
  }
  return await response.json();
};

export const deleteEmailTemplate = async (id: string): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/email-templates/${id}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    }
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Failed to delete template: ${response.statusText} - ${text}`);
  }
};
