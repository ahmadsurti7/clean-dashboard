import type { Permissions, BackendPermissions } from "@/hooks/use-permissions"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || process.env.BACKEND_URL || "http://localhost:8000"

export interface FinancialData {
  assets: number
  liabilities: number
  monthlySpending: number
  epfBalance: number
  creditScore: number
  investments: number
  lastUpdated: string
}

export interface ChatResponse {
  response: string
  timestamp: string
}

export class APIClient {
  private getToken: (() => Promise<string | null>) | null = null
  private maxRetries = 3
  private retryDelay = 1000 // 1 second

  // Set the token getter function (to be called from client components with Clerk's getToken)
  setTokenGetter(getToken: () => Promise<string | null>) {
    this.getToken = getToken
  }

  private async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  private async requestWithRetry<T>(endpoint: string, options: RequestInit = {}, retryCount = 0): Promise<T> {
    try {
      return await this.request<T>(endpoint, options)
    } catch (error) {
      const isRetryableError = error instanceof Error && (
        error.message.includes('Network error') ||
        error.message.includes('Server error') ||
        error.message.includes('fetch')
      )

      if (isRetryableError && retryCount < this.maxRetries) {
        console.warn(`Request failed, retrying (${retryCount + 1}/${this.maxRetries}):`, error.message)
        await this.delay(this.retryDelay * Math.pow(2, retryCount)) // Exponential backoff
        return this.requestWithRetry<T>(endpoint, options, retryCount + 1)
      }

      throw error
    }
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = API_BASE_URL ? `${API_BASE_URL}${endpoint}` : endpoint
    let token: string | null = null
    
    if (this.getToken) {
      try {
        token = await this.getToken()
      } catch (error) {
        console.error('Failed to get token:', error)
        throw new Error('Authentication token unavailable')
      }
    }
    
    const headers = {
      "Content-Type": "application/json",
      ...(token && { "Authorization": `Bearer ${token}` }),
      ...options.headers,
    }

    try {
      const response = await fetch(url, {
        headers,
        ...options,
      })

      if (response.status === 401) {
        // Token expired or invalid - redirect to sign-in
        if (typeof window !== 'undefined') {
          window.location.href = '/sign-in'
        }
        throw new Error('Authentication required')
      }

      if (response.status === 403) {
        throw new Error('Access denied - insufficient permissions')
      }

      if (response.status >= 500) {
        throw new Error('Server error - please try again later')
      }

      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error')
        throw new Error(`API request failed: ${response.status} ${response.statusText} - ${errorText}`)
      }

      return response.json()
    } catch (error) {
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new Error('Network error - please check your connection')
      }
      throw error
    }
  }

  async getFinancialData(permissions: Permissions): Promise<FinancialData> {
    const params = new URLSearchParams()
    // Map frontend permissions to backend format for the API call
    const backendPermissions: BackendPermissions = {
      assets: permissions.assets,
      liabilities: permissions.liabilities,
      transactions: permissions.transactions,
      epf_retirement: permissions.epf,
      credit_score: permissions.creditScore,
      investments: permissions.investments,
    }
    
    Object.entries(backendPermissions).forEach(([key, value]) => {
      params.append(key, value.toString())
    })

    return this.requestWithRetry<FinancialData>(`/api/data?${params.toString()}`)
  }

  async updatePermissions(permissions: BackendPermissions): Promise<{ success: boolean; message: string }> {
    return this.requestWithRetry<{ success: boolean; message: string }>("/api/permissions", {
      method: "POST",
      body: JSON.stringify(permissions),
    })
  }

  async getPermissions(): Promise<{ permissions: Permissions; lastUpdated: string | null; version: string }> {
    return this.requestWithRetry<{ permissions: Permissions; lastUpdated: string | null; version: string }>("/api/permissions")
  }

  async syncPermissions(localPermissions: Permissions | null, localTimestamp: string | null): Promise<{
    success: boolean;
    permissions: Permissions;
    source: 'local' | 'clerk' | 'default';
    lastUpdated: string;
  }> {
    return this.requestWithRetry<{
      success: boolean;
      permissions: Permissions;
      source: 'local' | 'clerk' | 'default';
      lastUpdated: string;
    }>("/api/permissions", {
      method: "PUT",
      body: JSON.stringify({ localPermissions, localTimestamp }),
    })
  }

  async getFinancialDataForUser(): Promise<{ success: boolean; data: FinancialData }> {
    return this.requestWithRetry<{ success: boolean; data: FinancialData }>("/api/financial-data")
  }

  async generateFinancialData(profile?: any): Promise<{ success: boolean; message: string; data: FinancialData }> {
    return this.requestWithRetry<{ success: boolean; message: string; data: FinancialData }>("/api/financial-data", {
      method: "POST",
      body: JSON.stringify({ profile }),
    })
  }

  async refreshFinancialData(newProfile?: any): Promise<{ success: boolean; message: string; data: FinancialData }> {
    return this.requestWithRetry<{ success: boolean; message: string; data: FinancialData }>("/api/financial-data", {
      method: "PUT",
      body: JSON.stringify({ newProfile }),
    })
  }

  async sendChatMessage(message: string, permissions: Permissions): Promise<ChatResponse> {
    // Map frontend permissions to backend format for the API call
    const backendPermissions: BackendPermissions = {
      assets: permissions.assets,
      liabilities: permissions.liabilities,
      transactions: permissions.transactions,
      epf_retirement: permissions.epf,
      credit_score: permissions.creditScore,
      investments: permissions.investments,
    }
    
    return this.requestWithRetry<ChatResponse>("/api/chat", {
      method: "POST",
      body: JSON.stringify({ message, permissions: backendPermissions }),
    })
  }
}

export const apiClient = new APIClient()
