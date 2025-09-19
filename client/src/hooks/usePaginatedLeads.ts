import { useState, useEffect, useCallback } from 'react';
import { fetchAllLeads, fetchLeads, PaginationResponse } from '@/services/leadsService';

interface UsePaginatedLeadsOptions {
  userId?: string;
  isAdmin?: boolean;
  initialPage?: number;
  initialLimit?: number;
  initialSearch?: string;
  initialStatus?: string;
  initialLeadType?: string;
  initialSortBy?: string;
  initialSortOrder?: string;
}

interface UsePaginatedLeadsReturn {
  leads: any[];
  pagination: PaginationResponse['pagination'] | null;
  filters: PaginationResponse['filters'] | null;
  isLoading: boolean;
  error: string | null;
  // Pagination handlers
  handlePageChange: (page: number) => void;
  handleLimitChange: (limit: number) => void;
  // Filter handlers
  handleSearchChange: (search: string) => void;
  handleStatusChange: (status: string) => void;
  handleLeadTypeChange: (leadType: string) => void;
  handleSortByChange: (sortBy: string) => void;
  handleSortOrderChange: (sortOrder: string) => void;
  handleClearFilters: () => void;
  // Utility
  refetch: () => void;
}

export const usePaginatedLeads = ({
  userId,
  isAdmin = false,
  initialPage = 1,
  initialLimit = 100,
  initialSearch = '',
  initialStatus = '',
  initialLeadType = '',
  initialSortBy = 'id',
  initialSortOrder = 'desc'
}: UsePaginatedLeadsOptions): UsePaginatedLeadsReturn => {
  const [leads, setLeads] = useState<any[]>([]);
  const [pagination, setPagination] = useState<PaginationResponse['pagination'] | null>(null);
  const [filters, setFilters] = useState<PaginationResponse['filters'] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Current state
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [currentLimit, setCurrentLimit] = useState(initialLimit);
  const [currentSearch, setCurrentSearch] = useState(initialSearch);
  const [currentStatus, setCurrentStatus] = useState(initialStatus);
  const [currentLeadType, setCurrentLeadType] = useState(initialLeadType);
  const [currentSortBy, setCurrentSortBy] = useState(initialSortBy);
  const [currentSortOrder, setCurrentSortOrder] = useState(initialSortOrder);

  const fetchData = useCallback(async () => {
    if (!userId && !isAdmin) return;

    setIsLoading(true);
    setError(null);

    try {
      let response: PaginationResponse;

      if (isAdmin) {
        response = await fetchAllLeads(
          currentPage,
          currentLimit,
          currentSearch,
          currentStatus,
          currentLeadType,
          currentSortBy,
          currentSortOrder
        );
      } else {
        response = await fetchLeads(
          userId!,
          currentPage,
          currentLimit,
          currentSearch,
          currentStatus,
          currentLeadType,
          currentSortBy,
          currentSortOrder
        );
      }

      setLeads(response.leads);
      setPagination(response.pagination);
      setFilters(response.filters);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch leads');
      console.error('Error fetching leads:', err);
    } finally {
      setIsLoading(false);
    }
  }, [
    userId,
    isAdmin,
    currentPage,
    currentLimit,
    currentSearch,
    currentStatus,
    currentLeadType,
    currentSortBy,
    currentSortOrder
  ]);

  // Fetch data when dependencies change
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handlers
  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  const handleLimitChange = useCallback((limit: number) => {
    setCurrentLimit(limit);
    setCurrentPage(1); // Reset to first page when changing limit
  }, []);

  const handleSearchChange = useCallback((search: string) => {
    setCurrentSearch(search);
    setCurrentPage(1); // Reset to first page when searching
  }, []);

  const handleStatusChange = useCallback((status: string) => {
    setCurrentStatus(status);
    setCurrentPage(1); // Reset to first page when filtering
  }, []);

  const handleLeadTypeChange = useCallback((leadType: string) => {
    setCurrentLeadType(leadType);
    setCurrentPage(1); // Reset to first page when filtering
  }, []);

  const handleSortByChange = useCallback((sortBy: string) => {
    setCurrentSortBy(sortBy);
    setCurrentPage(1); // Reset to first page when sorting
  }, []);

  const handleSortOrderChange = useCallback((sortOrder: string) => {
    setCurrentSortOrder(sortOrder);
    setCurrentPage(1); // Reset to first page when sorting
  }, []);

  const handleClearFilters = useCallback(() => {
    setCurrentSearch('');
    setCurrentStatus('');
    setCurrentLeadType('');
    setCurrentSortBy('id');
    setCurrentSortOrder('desc');
    setCurrentPage(1);
  }, []);

  return {
    leads,
    pagination,
    filters,
    isLoading,
    error,
    handlePageChange,
    handleLimitChange,
    handleSearchChange,
    handleStatusChange,
    handleLeadTypeChange,
    handleSortByChange,
    handleSortOrderChange,
    handleClearFilters,
    refetch: fetchData
  };
};

export default usePaginatedLeads;
