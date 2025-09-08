const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Enums matching the backend
export enum CallType {
  INCOMING = 'INCOMING',
  OUTGOING = 'OUTGOING',
  MISSED = 'MISSED'
}

export enum CustomerResponse {
  INTERESTED = 'INTERESTED',
  NOT_INTERESTED = 'NOT_INTERESTED',
  CALLBACK_REQUESTED = 'CALLBACK_REQUESTED',
  NO_ANSWER = 'NO_ANSWER'
}

export interface CreateCallReviewRequest {
  callDate: string; // ISO date string
  callDuration: number; // in minutes
  callType: CallType;
  customerResponse: CustomerResponse;
  discussionPoints: string;
  nextAction: string;
  followDate: string; // ISO date string
  rating: number; // 1-10
  remarks: string;
  leadId: string; // UUID
  reviewedById?: string; // UUID, optional
}

export interface CallReviewResponse {
  id: string;
  callDate: string;
  callDuration: number;
  callType: CallType;
  customerResponse: CustomerResponse;
  discussionPoints: string;
  nextAction: string;
  followDate: string;
  rating: number;
  remarks: string;
  leadId: string;
  sumbittedById: string;
  reviewedById?: string | null;
  lead: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    company: string;
    status?: string;
    phone?: string;
    source?: string;
  };
  sumbittedBy: {
    id: string;
    username: string;
    email: string;
  };
  reviewedBy?: {
    id: string;
    username: string;
    email: string;
  } | null;
}

export interface CallReviewsListResponse {
  callReviews: CallReviewResponse[];
  pagination?: {
    current: number;
    pages: number;
    total: number;
    limit: number;
  };
}

class CallReviewService {
  private async request(endpoint: string, options: RequestInit = {}, userId?: string) {
    const url = `${API_BASE_URL}${endpoint}${userId ? `?userId=${userId}` : ''}`;
    
    // Get token from sessionStorage (primary) or localStorage (fallback)
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `HTTP error! status: ${response.status}`);
      }

      // Handle 204 No Content responses
      if (response.status === 204) {
        return null;
      }

      return await response.json();
    } catch (error) {
      console.error('Call Review API request failed:', error);
      throw error;
    }
  }

  // Create a new call review
  async createCallReview(reviewData: CreateCallReviewRequest, userId: string): Promise<{ message: string; callReview: CallReviewResponse }> {
    return this.request('/call-reviews', {
      method: 'POST',
      body: JSON.stringify(reviewData),
    }, userId);
  }

  // Get all call reviews for a user
  async getCallReviews(
    userId: string, 
    page: number = 1, 
    limit: number = 10,
    filters: {
      leadId?: string;
      callType?: CallType;
      customerResponse?: CustomerResponse;
    } = {}
  ): Promise<CallReviewsListResponse> {
    let endpoint = `/call-reviews?page=${page}&limit=${limit}`;
    
    if (filters.leadId) endpoint += `&leadId=${filters.leadId}`;
    if (filters.callType) endpoint += `&callType=${filters.callType}`;
    if (filters.customerResponse) endpoint += `&customerResponse=${filters.customerResponse}`;
    
    return this.request(endpoint, {}, userId);
  }

  // Get a specific call review
  async getCallReviewById(reviewId: string, userId: string): Promise<{ callReview: CallReviewResponse }> {
    return this.request(`/call-reviews/${reviewId}`, {}, userId);
  }

  // Update a call review
  async updateCallReview(
    reviewId: string, 
    updateData: Partial<CreateCallReviewRequest>, 
    userId: string
  ): Promise<CallReviewResponse> {
    return this.request(`/call-reviews/${reviewId}`, {
      method: 'PUT',
      body: JSON.stringify(updateData),
    }, userId);
  }

  // Delete a call review
  async deleteCallReview(reviewId: string, userId: string): Promise<void> {
    return this.request(`/call-reviews/${reviewId}`, {
      method: 'DELETE',
    }, userId);
  }

  // Get call reviews for a specific lead
  async getCallReviewsByLeadId(leadId: string, userId: string): Promise<{
    callReviews: CallReviewResponse[];
    lead: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      company: string;
    };
  }> {
    return this.request(`/call-reviews/lead/${leadId}`, {}, userId);
  }

  // Helper function to convert form data to API format
  convertFormDataToRequest(formData: {
    callOutcome: string;
    callDuration: string;
    notes: string;
    nextAction: string;
    callType?: string;
    rating?: number;
    leadId: string;
    reviewedById?: string;
  }): CreateCallReviewRequest {
    // Convert call outcome to customer response
    const customerResponseMap: Record<string, CustomerResponse> = {
      'connected': CustomerResponse.INTERESTED,
      'voicemail': CustomerResponse.NO_ANSWER,
      'no-answer': CustomerResponse.NO_ANSWER,
      'busy': CustomerResponse.NO_ANSWER,
      'wrong-number': CustomerResponse.NO_ANSWER,
      'callback-requested': CustomerResponse.CALLBACK_REQUESTED,
      'not-interested': CustomerResponse.NOT_INTERESTED,
      'interested': CustomerResponse.INTERESTED
    };

    // Convert duration string to minutes
    const durationMap: Record<string, number> = {
      'under-1': 0.5,
      '1-5': 3,
      '5-15': 10,
      '15-30': 22,
      'over-30': 45
    };

    // Generate follow date (default to 1 week from now if not specified)
    const followDate = new Date();
    followDate.setDate(followDate.getDate() + 7);

    return {
      callDate: new Date().toISOString(),
      callDuration: durationMap[formData.callDuration] || 5,
      callType: (formData.callType as CallType) || CallType.OUTGOING,
      customerResponse: customerResponseMap[formData.callOutcome] || CustomerResponse.NO_ANSWER,
      discussionPoints: formData.notes,
      nextAction: formData.nextAction || 'follow-up-call',
      followDate: followDate.toISOString(),
      rating: formData.rating || 5,
      remarks: formData.notes,
      leadId: formData.leadId,
      reviewedById: formData.reviewedById
    };
  }
}

// Export singleton instance
const callReviewService = new CallReviewService();
export default callReviewService;
