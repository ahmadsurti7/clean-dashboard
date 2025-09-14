import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@clerk/nextjs';
import type { FinancialData, UserFinancialProfile } from '@/lib/migration';

interface FinancialDataState {
  data: FinancialData | null;
  profile: UserFinancialProfile | null;
  loading: boolean;
  error: string | null;
}

interface UseFinancialDataReturn extends FinancialDataState {
  refreshData: () => Promise<void>;
  generateData: (profile?: UserFinancialProfile) => Promise<void>;
  updateProfile: (profile: UserFinancialProfile) => Promise<void>;
  applyTemplate: (templateKey: string, customizations?: Partial<UserFinancialProfile>) => Promise<void>;
  clearError: () => void;
}

export function useFinancialData(): UseFinancialDataReturn {
  const { isSignedIn, getToken } = useAuth();
  const [state, setState] = useState<FinancialDataState>({
    data: null,
    profile: null,
    loading: false,
    error: null
  });

  // Helper function to make authenticated API calls
  const apiCall = useCallback(async (endpoint: string, options: RequestInit = {}) => {
    if (!isSignedIn) {
      throw new Error('User not authenticated');
    }

    const token = await getToken();
    const response = await fetch(endpoint, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(errorData.error || `HTTP ${response.status}`);
    }

    return response.json();
  }, [isSignedIn, getToken]);

  // Fetch financial data
  const fetchData = useCallback(async () => {
    if (!isSignedIn) return;

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const [dataResponse, profileResponse] = await Promise.all([
        apiCall('/api/financial-data'),
        apiCall('/api/financial-data/profile')
      ]);

      setState(prev => ({
        ...prev,
        data: dataResponse.data || null,
        profile: profileResponse.profile || null,
        loading: false
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to fetch financial data',
        loading: false
      }));
    }
  }, [isSignedIn, apiCall]);

  // Refresh financial data
  const refreshData = useCallback(async () => {
    if (!isSignedIn) return;

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const response = await apiCall('/api/financial-data/refresh', {
        method: 'POST',
        body: JSON.stringify({})
      });

      setState(prev => ({
        ...prev,
        data: response.data,
        loading: false
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to refresh financial data',
        loading: false
      }));
    }
  }, [isSignedIn, apiCall]);

  // Generate new financial data
  const generateData = useCallback(async (profile?: UserFinancialProfile) => {
    if (!isSignedIn) return;

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const response = await apiCall('/api/financial-data/generate', {
        method: 'POST',
        body: JSON.stringify({ profile })
      });

      setState(prev => ({
        ...prev,
        data: response.data,
        profile: response.profile || prev.profile,
        loading: false
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to generate financial data',
        loading: false
      }));
    }
  }, [isSignedIn, apiCall]);

  // Update financial profile
  const updateProfile = useCallback(async (profile: UserFinancialProfile) => {
    if (!isSignedIn) return;

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const response = await apiCall('/api/financial-data/profile', {
        method: 'PUT',
        body: JSON.stringify({ profile })
      });

      setState(prev => ({
        ...prev,
        profile: response.profile,
        loading: false
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to update profile',
        loading: false
      }));
    }
  }, [isSignedIn, apiCall]);

  // Apply template
  const applyTemplate = useCallback(async (
    templateKey: string, 
    customizations?: Partial<UserFinancialProfile>
  ) => {
    if (!isSignedIn) return;

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const response = await apiCall('/api/financial-data/templates', {
        method: 'POST',
        body: JSON.stringify({ templateKey, customizations })
      });

      setState(prev => ({
        ...prev,
        data: response.data,
        profile: response.profile,
        loading: false
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to apply template',
        loading: false
      }));
    }
  }, [isSignedIn, apiCall]);

  // Clear error
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  // Fetch data on mount and when authentication changes
  useEffect(() => {
    if (isSignedIn) {
      fetchData();
    } else {
      setState({
        data: null,
        profile: null,
        loading: false,
        error: null
      });
    }
  }, [isSignedIn, fetchData]);

  return {
    ...state,
    refreshData,
    generateData,
    updateProfile,
    applyTemplate,
    clearError
  };
}

// Hook to get available templates
export function useFinancialTemplates() {
  const { isSignedIn, getToken } = useAuth();
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTemplates = useCallback(async () => {
    if (!isSignedIn) return;

    setLoading(true);
    setError(null);

    try {
      const token = await getToken();
      const response = await fetch('/api/financial-data/templates', {
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch templates');
      }

      const data = await response.json();
      setTemplates(data.templates || []);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to fetch templates');
    } finally {
      setLoading(false);
    }
  }, [isSignedIn, getToken]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  return {
    templates,
    loading,
    error,
    refetch: fetchTemplates
  };
}