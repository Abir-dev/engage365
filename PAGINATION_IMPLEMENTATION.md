# Pagination Implementation Guide

This document explains the new pagination system implemented across all dashboard components.

## Overview

The pagination system has been implemented with the following features:
- **Page size options**: 25, 50, 100, 200, 500, 1000 (default: 100)
- **Search functionality**: Search across multiple lead fields
- **Filtering**: Filter by status and lead type
- **Sorting**: Sort by various fields with ascending/descending order
- **Navigation**: Previous/Next buttons, page numbers, first/last page buttons
- **Metadata**: Shows current page, total pages, total count, and items per page

## Server-Side Changes

### Updated API Endpoints

Both `/api/leads` and `/api/leads/all` endpoints now support:

**Query Parameters:**
- `page` (number): Current page number (default: 1)
- `limit` (number): Items per page (default: 100)
- `search` (string): Search term for filtering leads
- `status` (string): Filter by lead status
- `leadType` (string): Filter by lead type
- `sortBy` (string): Field to sort by (id, date, customerName, status, createdAt, updatedAt)
- `sortOrder` (string): Sort order (asc, desc)

**Response Format:**
```json
{
  "leads": [...],
  "pagination": {
    "currentPage": 1,
    "totalPages": 10,
    "totalCount": 1000,
    "limit": 100,
    "hasNextPage": true,
    "hasPreviousPage": false,
    "nextPage": 2,
    "previousPage": null
  },
  "filters": {
    "search": "",
    "status": "",
    "leadType": "",
    "sortBy": "id",
    "sortOrder": "desc"
  }
}
```

## Client-Side Components

### New Components

1. **PaginationControls** (`client/src/components/common/PaginationControls.tsx`)
   - Handles page navigation
   - Shows page information
   - Includes items per page selector

2. **LeadFilters** (`client/src/components/common/LeadFilters.tsx`)
   - Search input
   - Status filter dropdown
   - Lead type filter dropdown
   - Sort by and sort order selectors
   - Clear filters button

3. **usePaginatedLeads Hook** (`client/src/hooks/usePaginatedLeads.ts`)
   - Manages pagination state
   - Handles API calls
   - Provides filter and pagination handlers

### Updated Dashboard Components

All dashboard components now support pagination:

- **AdminDashboard**: Full pagination with search, filters, and sorting
- **EmployeeDashboard**: Pagination for employee's leads
- **TeamLeadDashboard**: Pagination for team lead's accessible leads

## Usage Examples

### Basic Usage with Hook

```typescript
import { usePaginatedLeads } from '@/hooks/usePaginatedLeads';

const MyComponent = ({ userId, isAdmin }) => {
  const {
    leads,
    pagination,
    filters,
    isLoading,
    error,
    handlePageChange,
    handleLimitChange,
    handleSearchChange,
    handleStatusChange,
    handleClearFilters,
    refetch
  } = usePaginatedLeads({
    userId,
    isAdmin,
    initialLimit: 100
  });

  return (
    <div>
      {isLoading && <div>Loading...</div>}
      {error && <div>Error: {error}</div>}
      
      <LeadFilters
        search={filters?.search || ''}
        status={filters?.status || ''}
        onSearchChange={handleSearchChange}
        onStatusChange={handleStatusChange}
        onClearFilters={handleClearFilters}
      />
      
      <LeadTable leads={leads} />
      
      {pagination && (
        <PaginationControls
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          totalCount={pagination.totalCount}
          limit={pagination.limit}
          hasNextPage={pagination.hasNextPage}
          hasPreviousPage={pagination.hasPreviousPage}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
        />
      )}
    </div>
  );
};
```

### Using with Dashboard Components

```typescript
import PaginatedLeadsExample from '@/components/examples/PaginatedLeadsExample';

const App = () => {
  return (
    <PaginatedLeadsExample
      userRole="admin"
      userId="user123"
      teamMembers={teamMembers}
      analytics={analytics}
      onApproveLead={handleApproveLead}
      onRejectLead={handleRejectLead}
      // ... other handlers
    />
  );
};
```

## Migration Guide

### For Existing Components

1. **Update Props Interface**: Add pagination and filter props to your dashboard component
2. **Add Pagination Controls**: Include `PaginationControls` and `LeadFilters` components
3. **Update API Calls**: Use the new paginated API endpoints
4. **Handle State**: Use the `usePaginatedLeads` hook or implement similar state management

### Example Migration

**Before:**
```typescript
const MyDashboard = ({ leads, onRefresh }) => {
  return (
    <div>
      <LeadTable leads={leads} />
      <button onClick={onRefresh}>Refresh</button>
    </div>
  );
};
```

**After:**
```typescript
const MyDashboard = ({ 
  leads, 
  pagination, 
  filters, 
  isLoading,
  onPageChange, 
  onLimitChange, 
  onSearchChange,
  onRefresh 
}) => {
  return (
    <div>
      <LeadFilters
        search={filters?.search || ''}
        onSearchChange={onSearchChange}
        onClearFilters={() => onSearchChange('')}
      />
      
      <LeadTable leads={leads} />
      
      {pagination && (
        <PaginationControls
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          totalCount={pagination.totalCount}
          limit={pagination.limit}
          hasNextPage={pagination.hasNextPage}
          hasPreviousPage={pagination.hasPreviousPage}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
        />
      )}
      
      <button onClick={onRefresh} disabled={isLoading}>
        {isLoading ? 'Loading...' : 'Refresh'}
      </button>
    </div>
  );
};
```

## Performance Considerations

1. **Default Page Size**: Set to 100 for optimal performance
2. **Search Debouncing**: Consider implementing debouncing for search input
3. **Caching**: Implement caching for frequently accessed pages
4. **Virtual Scrolling**: For very large datasets, consider virtual scrolling

## Testing

The pagination system can be tested by:

1. **Page Navigation**: Click through different pages
2. **Page Size Changes**: Change items per page and verify data updates
3. **Search**: Enter search terms and verify filtering
4. **Sorting**: Change sort fields and orders
5. **Filtering**: Apply status and lead type filters
6. **Clear Filters**: Reset all filters and verify data

## Future Enhancements

Potential improvements for the pagination system:

1. **URL State Management**: Store pagination state in URL for bookmarking
2. **Infinite Scroll**: Alternative to traditional pagination
3. **Advanced Filters**: Date ranges, custom field filters
4. **Export**: Export paginated results
5. **Bulk Operations**: Select and operate on multiple pages
6. **Real-time Updates**: WebSocket integration for live data updates

## Troubleshooting

### Common Issues

1. **Empty Results**: Check if filters are too restrictive
2. **Slow Loading**: Reduce page size or optimize queries
3. **State Sync**: Ensure parent component properly manages pagination state
4. **API Errors**: Check server logs for pagination-related errors

### Debug Tips

1. Enable console logging in the `usePaginatedLeads` hook
2. Check network requests in browser dev tools
3. Verify API response format matches expected structure
4. Test with different user roles and permissions
