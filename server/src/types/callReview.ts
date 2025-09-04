import { CallType, CustomerResponse } from '../generated/prisma';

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

export interface UpdateCallReviewRequest {
  callDate?: string;
  callDuration?: number;
  callType?: CallType;
  customerResponse?: CustomerResponse;
  discussionPoints?: string;
  nextAction?: string;
  followDate?: string;
  rating?: number;
  remarks?: string;
  reviewedById?: string | null;
}

export interface CallReviewQueryParams {
  page?: string;
  limit?: string;
  leadId?: string;
  callType?: CallType;
  customerResponse?: CustomerResponse;
  userId?: string; // For development/testing
}

export interface CallReviewResponse {
  id: string;
  callDate: Date;
  callDuration: number;
  callType: CallType;
  customerResponse: CustomerResponse;
  discussionPoints: string;
  nextAction: string;
  followDate: Date;
  rating: number;
  remarks: string;
  leadId: string;
  sumbittedById: string; // Note: using the typo from schema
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

export interface PaginatedCallReviewResponse {
  callReviews: CallReviewResponse[];
  pagination: {
    current: number;
    pages: number;
    total: number;
    limit: number;
  };
}

export interface CallReviewError {
  error: string;
  message?: string;
  details?: any;
}

// Validation constants
export const CALL_REVIEW_VALIDATION = {
  RATING_MIN: 1,
  RATING_MAX: 10,
  CALL_DURATION_MIN: 0,
  CALL_DURATION_MAX: 999, // minutes
  MAX_TEXT_LENGTH: 2000,
  REQUIRED_FIELDS: [
    'callDate',
    'callDuration',
    'callType',
    'customerResponse',
    'discussionPoints',
    'nextAction',
    'followDate',
    'rating',
    'remarks',
    'leadId'
  ]
} as const;

// Helper function to validate call review data
export const validateCallReviewData = (data: any): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];

  // Check required fields
  for (const field of CALL_REVIEW_VALIDATION.REQUIRED_FIELDS) {
    if (data[field] === undefined || data[field] === null || data[field] === '') {
      errors.push(`${field} is required`);
    }
  }

  // Validate rating range
  if (data.rating !== undefined) {
    const rating = Number(data.rating);
    if (isNaN(rating) || rating < CALL_REVIEW_VALIDATION.RATING_MIN || rating > CALL_REVIEW_VALIDATION.RATING_MAX) {
      errors.push(`Rating must be between ${CALL_REVIEW_VALIDATION.RATING_MIN} and ${CALL_REVIEW_VALIDATION.RATING_MAX}`);
    }
  }

  // Validate call duration
  if (data.callDuration !== undefined) {
    const duration = Number(data.callDuration);
    if (isNaN(duration) || duration < CALL_REVIEW_VALIDATION.CALL_DURATION_MIN || duration > CALL_REVIEW_VALIDATION.CALL_DURATION_MAX) {
      errors.push(`Call duration must be between ${CALL_REVIEW_VALIDATION.CALL_DURATION_MIN} and ${CALL_REVIEW_VALIDATION.CALL_DURATION_MAX} minutes`);
    }
  }

  // Validate dates
  if (data.callDate && isNaN(new Date(data.callDate).getTime())) {
    errors.push('callDate must be a valid date');
  }

  if (data.followDate && isNaN(new Date(data.followDate).getTime())) {
    errors.push('followDate must be a valid date');
  }

  // Validate text field lengths
  if (data.discussionPoints && data.discussionPoints.length > CALL_REVIEW_VALIDATION.MAX_TEXT_LENGTH) {
    errors.push(`discussionPoints must be less than ${CALL_REVIEW_VALIDATION.MAX_TEXT_LENGTH} characters`);
  }

  if (data.nextAction && data.nextAction.length > CALL_REVIEW_VALIDATION.MAX_TEXT_LENGTH) {
    errors.push(`nextAction must be less than ${CALL_REVIEW_VALIDATION.MAX_TEXT_LENGTH} characters`);
  }

  if (data.remarks && data.remarks.length > CALL_REVIEW_VALIDATION.MAX_TEXT_LENGTH) {
    errors.push(`remarks must be less than ${CALL_REVIEW_VALIDATION.MAX_TEXT_LENGTH} characters`);
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};
