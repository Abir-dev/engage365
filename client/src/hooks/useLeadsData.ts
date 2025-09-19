import { useState, useEffect, useCallback } from 'react';
import { fetchAllLeads, fetchLeads, Lead, PaginationResponse } from '@/services/leadsService';

interface UseLeadsDataProps {
  userId: string;
  userRole: string;
  isAuthenticated: boolean;
}

interface UseLeadsDataReturn {
  leads: Lead[];
  pagination: PaginationResponse['pagination'] | null;
  filters: PaginationResponse['filters'] | null;
  isLoading: boolean;
  error: string | null;
  refetch: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    leadType?: string;
    owner?: string;
    sortBy?: string;
    sortOrder?: string;
  }) => Promise<void>;
}

export const useLeadsData = ({ 
  userId, 
  userRole, 
  isAuthenticated 
}: UseLeadsDataProps): UseLeadsDataReturn => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [pagination, setPagination] = useState<PaginationResponse['pagination'] | null>(null);
  const [filters, setFilters] = useState<PaginationResponse['filters'] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async (params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    leadType?: string;
    owner?: string;
    sortBy?: string;
    sortOrder?: string;
  } = {}) => {
    if (!isAuthenticated || !userId) return;

    setIsLoading(true);
    setError(null);

    try {
      const {
        page = 1,
        limit = 100,
        search = '',
        status = 'all',
        leadType = 'all',
        owner = 'all',
        sortBy = 'id',
        sortOrder = 'desc'
      } = params;

      let response: PaginationResponse;
      
      if (userRole === "ADMIN") {
        response = await fetchAllLeads(
          page,
          limit,
          search,
          status,
          leadType,
          owner,
          sortBy,
          sortOrder
        );
      } else {
        response = await fetchLeads(
          userId,
          page,
          limit,
          search,
          status,
          leadType,
          owner,
          sortBy,
          sortOrder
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
  }, [isAuthenticated, userId, userRole]);

  // Initial data fetch
  useEffect(() => {
    if (isAuthenticated && userId) {
      fetchData();
    }
  }, [isAuthenticated, userId, fetchData]);

  return {
    leads,
    pagination,
    filters,
    isLoading,
    error,
    refetch: fetchData
  };
};
