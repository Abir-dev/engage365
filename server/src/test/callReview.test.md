# Call Review API Testing Guide

This guide provides examples for testing the Call Review API endpoints using tools like Postman, curl, or any HTTP client.

## Base URL
```
http://localhost:5000/api/call-reviews
```

## Authentication
All endpoints require authentication via:
1. JWT token in Authorization header: `Bearer YOUR_JWT_TOKEN`
2. OR userId query parameter for development: `?userId=YOUR_USER_UUID`

## API Endpoints

### 1. Create Call Review
**POST** `/api/call-reviews`

```json
{
  "callDate": "2024-01-15T10:30:00Z",
  "callDuration": 15,
  "callType": "OUTGOING",
  "customerResponse": "INTERESTED",
  "discussionPoints": "Customer showed interest in our premium package. Discussed pricing and features.",
  "nextAction": "Send detailed proposal and schedule follow-up meeting",
  "followDate": "2024-01-20T14:00:00Z",
  "rating": 8,
  "remarks": "Very promising lead. Customer has budget approved for Q1.",
  "leadId": "123e4567-e89b-12d3-a456-426614174000",
  "reviewedById": "987f6543-e21c-98d7-b654-321987654321"
}
```

**Expected Response (201):**
```json
{
  "message": "Call review created successfully",
  "callReview": {
    "id": "uuid-generated-id",
    "callDate": "2024-01-15T10:30:00.000Z",
    "callDuration": 15,
    "callType": "OUTGOING",
    "customerResponse": "INTERESTED",
    "discussionPoints": "Customer showed interest in our premium package...",
    "nextAction": "Send detailed proposal and schedule follow-up meeting",
    "followDate": "2024-01-20T14:00:00.000Z",
    "rating": 8,
    "remarks": "Very promising lead. Customer has budget approved for Q1.",
    "leadId": "123e4567-e89b-12d3-a456-426614174000",
    "sumbittedById": "user-id",
    "reviewedById": "987f6543-e21c-98d7-b654-321987654321",
    "lead": {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com",
      "company": "Acme Corp"
    },
    "sumbittedBy": {
      "id": "user-id",
      "username": "john_reviewer",
      "email": "john@company.com"
    },
    "reviewedBy": {
      "id": "987f6543-e21c-98d7-b654-321987654321",
      "username": "manager",
      "email": "manager@company.com"
    }
  }
}
```

### 2. Get All Call Reviews
**GET** `/api/call-reviews?page=1&limit=10&callType=OUTGOING`

**Expected Response (200):**
```json
{
  "callReviews": [
    {
      "id": "uuid",
      "callDate": "2024-01-15T10:30:00.000Z",
      "callDuration": 15,
      "callType": "OUTGOING",
      "customerResponse": "INTERESTED",
      "rating": 8,
      "lead": {
        "id": "lead-uuid",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john.doe@example.com",
        "company": "Acme Corp",
        "status": "NEW"
      },
      "sumbittedBy": {
        "id": "user-id",
        "username": "reviewer",
        "email": "reviewer@company.com"
      }
    }
  ],
  "pagination": {
    "current": 1,
    "pages": 3,
    "total": 25,
    "limit": 10
  }
}
```

### 3. Get Call Review by ID
**GET** `/api/call-reviews/{call-review-id}`

### 4. Update Call Review
**PUT** `/api/call-reviews/{call-review-id}`

```json
{
  "rating": 9,
  "remarks": "Updated remarks after follow-up call",
  "customerResponse": "CALLBACK_REQUESTED"
}
```

### 5. Delete Call Review
**DELETE** `/api/call-reviews/{call-review-id}`

**Expected Response (200):**
```json
{
  "message": "Call review deleted successfully"
}
```

### 6. Get Call Reviews by Lead ID
**GET** `/api/call-reviews/lead/{lead-id}`

## Error Responses

### 400 Bad Request
```json
{
  "message": "All fields are required: callDate, callDuration, callType, customerResponse, discussionPoints, nextAction, followDate, rating, remarks, leadId"
}
```

### 401 Unauthorized
```json
{
  "message": "Access token is required"
}
```

### 404 Not Found
```json
{
  "message": "Call review not found or access denied"
}
```

### 500 Internal Server Error
```json
{
  "error": "Failed to create call review"
}
```

## Testing with curl

### Create Call Review
```bash
curl -X POST http://localhost:5000/api/call-reviews?userId=your-user-id \
  -H "Content-Type: application/json" \
  -d '{
    "callDate": "2024-01-15T10:30:00Z",
    "callDuration": 15,
    "callType": "OUTGOING",
    "customerResponse": "INTERESTED",
    "discussionPoints": "Customer showed interest in our premium package.",
    "nextAction": "Send detailed proposal",
    "followDate": "2024-01-20T14:00:00Z",
    "rating": 8,
    "remarks": "Very promising lead.",
    "leadId": "your-lead-id"
  }'
```

### Get All Call Reviews
```bash
curl -X GET "http://localhost:5000/api/call-reviews?userId=your-user-id&page=1&limit=5"
```

### Get Call Review by ID
```bash
curl -X GET "http://localhost:5000/api/call-reviews/call-review-id?userId=your-user-id"
```

## Validation Rules

1. **Required Fields**: callDate, callDuration, callType, customerResponse, discussionPoints, nextAction, followDate, rating, remarks, leadId
2. **Rating**: Must be between 1-10
3. **Call Duration**: Must be a positive number (minutes)
4. **Call Type**: Must be one of: INCOMING, OUTGOING, MISSED
5. **Customer Response**: Must be one of: INTERESTED, NOT_INTERESTED, CALLBACK_REQUESTED, NO_ANSWER
6. **Dates**: Must be valid ISO date strings
7. **User Access**: Users can only access their own call reviews (based on sumbittedById)

## Notes

- The schema has a typo: `sumbittedById` instead of `submittedById`
- All dates should be provided in ISO 8601 format
- The API includes pagination for list endpoints
- Users can only view, edit, and delete their own call reviews
- Lead access is verified before creating call reviews
