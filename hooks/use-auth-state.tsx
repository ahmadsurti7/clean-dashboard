"use client"

import { useState, useEffect, useCallback } from "react"
import { useUser, useAuth } from "@clerk/nextjs"
// API client functions for auth operations
async function fetchUserData(): Promise<User | null> {
  try {
    const response = await fetch('/api/auth/user')
    if (!response.ok) {
      if (response.status === 404) return null
      throw new Error('Failed to fetch user data')
    }
    const data = await response.json()
    return data.user
  } catch (error) {
    console.error('Failed to fetch user data:', error)
    return null
  }
}

async function fetchMigrationStatus(): Promise<any | null> {
  try {
    const response = await fetch('/api/auth/migration-status')
    if (!response.ok) {
      throw new Error('Failed to fetch migration status')
    }
    const data = await response.json()
    return data.migrationStatus
  } catch (error) {
    console.error('Failed to fetch migration status:', error)
    return null
  }
}

async function updatePreferencesAPI(preferences: Partial<User['preferences']>): Promise<void> {
  const response = await fetch('/api/auth/preferences', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(preferences),
  })
  
  if (!response.ok) {
    throw new Error('Failed to update preferences')
  }
}

async function updateProfileAPI(profile: Partial<User['profile']>): Promise<void> {
  const response = await fetch('/api/auth/profile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  })
  
  if (!response.ok) {
    throw new Error('Failed to update profile')
  }
}
import type { User } from "@/lib/auth"
import { useAuthErrorHandler, AuthErrorType } from "@/components/auth-error-boundary"

export interface AuthState {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  error: Error | null
  migrationStatus: any | null
  retryCount: number
  isRetrying: boolean
}

export interface AuthActions {
  refreshUser: () => Promise<void>
  updatePreferences: (preferences: Partial<User['preferences']>) => Promise<void>
  updateProfile: (profile: Partial<User['profile']>) => Promise<void>
  clearError: () => void
  retryAuth: () => Promise<void>
}

export function useAuthState(): AuthState & AuthActions {
  const { user: clerkUser, isLoaded: clerkLoaded } = useUser()
  const { isSignedIn } = useAuth()
  const { handleAuthError, errorLogger } = useAuthErrorHandler()
  
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
    error: null,
    migrationStatus: null,
    retryCount: 0,
    isRetrying: false,
  })

  // Refresh user data from Clerk via API with enhanced error handling
  const refreshUser = useCallback(async () => {
    if (!clerkLoaded || !isSignedIn) {
      setAuthState(prev => ({
        ...prev,
        user: null,
        isLoading: false,
        isAuthenticated: false,
        error: null,
        retryCount: 0,
        isRetrying: false,
      }))
      return
    }

    try {
      setAuthState(prev => ({ ...prev, isLoading: true, error: null }))
      
      // Try to get user data from API first, fallback to Clerk user object
      let user = await fetchUserData()
      let migrationStatus = await fetchMigrationStatus()
      
      if (!user && clerkUser) {
        // Fallback to Clerk user object if API fails
        user = {
          id: clerkUser.id,
          name: clerkUser.fullName || clerkUser.firstName || 'User',
          email: clerkUser.primaryEmailAddress?.emailAddress || '',
          avatar: clerkUser.imageUrl,
          role: 'user',
          preferences: {
            theme: 'light',
            currency: 'USD',
            notifications: true
          },
          profile: {
            company: '',
            position: '',
            phone: '',
            location: ''
          }
        }
        migrationStatus = { migrated: false }
      }

      setAuthState(prev => ({
        ...prev,
        user,
        isAuthenticated: !!user,
        isLoading: false,
        migrationStatus,
        retryCount: 0, // Reset retry count on success
      }))
    } catch (error) {
      const authError = error instanceof Error ? error : new Error('Failed to load user data')
      errorLogger.logError(authError, { context: 'refreshUser', clerkUserId: clerkUser?.id })
      
      const errorType = errorLogger.categorizeError(authError)
      
      setAuthState(prev => ({
        ...prev,
        error: authError,
        isLoading: false,
        retryCount: prev.retryCount + 1,
      }))
      
      // Only handle certain types of errors automatically
      if (errorType === AuthErrorType.AUTHENTICATION || errorType === AuthErrorType.SESSION_EXPIRED) {
        handleAuthError(authError, { context: 'refreshUser' })
      }
    }
  }, [clerkLoaded, isSignedIn, clerkUser, handleAuthError, errorLogger])

  // Update user preferences with optimistic updates
  const updatePreferences = useCallback(async (preferences: Partial<User['preferences']>) => {
    if (!authState.user) {
      throw new Error('User not authenticated')
    }

    // Optimistic update
    const updatedUser = {
      ...authState.user,
      preferences: { ...authState.user.preferences, ...preferences }
    }
    
    setAuthState(prev => ({ ...prev, user: updatedUser }))

    try {
      await updatePreferencesAPI(preferences)
      // Store in localStorage as backup
      localStorage.setItem('user-preferences', JSON.stringify(updatedUser.preferences))
    } catch (error) {
      // Revert optimistic update on error
      setAuthState(prev => ({ ...prev, user: authState.user }))
      const authError = error instanceof Error ? error : new Error('Failed to update preferences')
      handleAuthError(authError)
      throw authError
    }
  }, [authState.user, handleAuthError])

  // Update user profile with optimistic updates
  const updateProfile = useCallback(async (profile: Partial<User['profile']>) => {
    if (!authState.user) {
      throw new Error('User not authenticated')
    }

    // Optimistic update
    const updatedUser = {
      ...authState.user,
      profile: { ...authState.user.profile, ...profile }
    }
    
    setAuthState(prev => ({ ...prev, user: updatedUser }))

    try {
      await updateProfileAPI(profile)
      // Store in localStorage as backup
      localStorage.setItem('user-profile', JSON.stringify(updatedUser.profile))
    } catch (error) {
      // Revert optimistic update on error
      setAuthState(prev => ({ ...prev, user: authState.user }))
      const authError = error instanceof Error ? error : new Error('Failed to update profile')
      handleAuthError(authError)
      throw authError
    }
  }, [authState.user, handleAuthError])

  // Clear error state
  const clearError = useCallback(() => {
    setAuthState(prev => ({ ...prev, error: null, retryCount: 0 }))
  }, [])

  // Retry authentication with exponential backoff
  const retryAuth = useCallback(async () => {
    const maxRetries = 3
    
    if (authState.retryCount >= maxRetries) {
      console.warn('Max retry attempts reached for authentication')
      return
    }

    setAuthState(prev => ({ ...prev, isRetrying: true }))

    try {
      // Wait with exponential backoff
      const delay = Math.min(1000 * Math.pow(2, authState.retryCount), 10000)
      await new Promise(resolve => setTimeout(resolve, delay))

      await refreshUser()
    } catch (error) {
      errorLogger.logError(
        error instanceof Error ? error : new Error('Retry authentication failed'),
        { context: 'retryAuth', retryCount: authState.retryCount }
      )
    } finally {
      setAuthState(prev => ({ ...prev, isRetrying: false }))
    }
  }, [authState.retryCount, refreshUser, errorLogger])

  // Initialize and sync with Clerk state
  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  // Listen for Clerk user changes
  useEffect(() => {
    if (clerkLoaded) {
      refreshUser()
    }
  }, [clerkUser?.id, clerkUser?.updatedAt, clerkLoaded, refreshUser])

  return {
    ...authState,
    refreshUser,
    updatePreferences,
    updateProfile,
    clearError,
    retryAuth,
  }
}

// Hook for components that need authentication status only
export function useAuthStatus() {
  const { isAuthenticated, isLoading, error } = useAuthState()
  return { isAuthenticated, isLoading, error }
}

// Hook for components that need user data
export function useAuthUser() {
  const { user, isLoading, error, refreshUser } = useAuthState()
  return { user, isLoading, error, refreshUser }
}