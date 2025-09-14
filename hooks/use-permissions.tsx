"use client"

import type React from "react"

import { useState, useEffect, createContext, useContext } from "react"
import { useAuth, useUser } from "@clerk/nextjs"
import { apiClient } from "@/lib/api"

export interface Permissions {
  assets: boolean
  liabilities: boolean
  transactions: boolean
  epf: boolean
  creditScore: boolean
  investments: boolean
}

// Backend permission mapping
export interface BackendPermissions {
  assets: boolean
  liabilities: boolean
  transactions: boolean
  epf_retirement: boolean
  credit_score: boolean
  investments: boolean
}

// Clerk metadata interface for permissions
interface ClerkPermissionsMetadata {
  permissions?: Permissions
  permissionsLastUpdated?: string
  permissionsVersion?: string
}

// Helper functions to map between frontend and backend permission formats
function mapToBackendPermissions(frontendPermissions: Permissions): BackendPermissions {
  return {
    assets: frontendPermissions.assets,
    liabilities: frontendPermissions.liabilities,
    transactions: frontendPermissions.transactions,
    epf_retirement: frontendPermissions.epf,
    credit_score: frontendPermissions.creditScore,
    investments: frontendPermissions.investments,
  }
}

function mapFromBackendPermissions(backendPermissions: BackendPermissions): Permissions {
  return {
    assets: backendPermissions.assets,
    liabilities: backendPermissions.liabilities,
    transactions: backendPermissions.transactions,
    epf: backendPermissions.epf_retirement,
    creditScore: backendPermissions.credit_score,
    investments: backendPermissions.investments,
  }
}

const defaultPermissions: Permissions = {
  assets: true,
  liabilities: true,
  transactions: true,
  epf: false,
  creditScore: false,
  investments: true,
}

interface PermissionsContextType {
  permissions: Permissions
  updatePermissions: (newPermissions: Permissions) => Promise<void>
  isLoading: boolean
  syncError: Error | null
  clearSyncError: () => void
}

const PermissionsContext = createContext<PermissionsContextType | undefined>(undefined)

export function usePermissions() {
  const context = useContext(PermissionsContext)
  const [permissions, setPermissions] = useState<Permissions>(defaultPermissions)
  const [isLoading, setIsLoading] = useState(false)
  const [syncError, setSyncError] = useState<Error | null>(null)
  const { getToken, isSignedIn } = useAuth()
  const { user } = useUser()

  // Set up API client with Clerk token getter
  useEffect(() => {
    if (getToken && isSignedIn) {
      apiClient.setTokenGetter(getToken)
    }
  }, [getToken, isSignedIn])

  // Sync permissions to Clerk metadata
  const syncPermissionsToClerk = async (newPermissions: Permissions): Promise<void> => {
    if (!user || !isSignedIn) return

    try {
      const metadata: ClerkPermissionsMetadata = {
        permissions: newPermissions,
        permissionsLastUpdated: new Date().toISOString(),
        permissionsVersion: '1.0.0'
      }

      await user.update({
        privateMetadata: {
          ...user.privateMetadata,
          ...metadata
        }
      })
    } catch (error) {
      console.error("Failed to sync permissions to Clerk:", error)
      throw error
    }
  }

  // Load permissions from Clerk metadata
  const loadPermissionsFromClerk = async (): Promise<Permissions | null> => {
    if (!user || !isSignedIn) return null

    try {
      const metadata = user.privateMetadata as ClerkPermissionsMetadata
      return metadata.permissions || null
    } catch (error) {
      console.error("Failed to load permissions from Clerk:", error)
      return null
    }
  }

  // Resolve conflicts between localStorage and Clerk metadata
  const resolvePermissionConflicts = async (
    localPermissions: Permissions | null,
    clerkPermissions: Permissions | null
  ): Promise<Permissions> => {
    // If no conflicts, use available data
    if (!localPermissions && !clerkPermissions) {
      return defaultPermissions
    }
    
    if (!localPermissions) {
      return clerkPermissions!
    }
    
    if (!clerkPermissions) {
      // Sync local to Clerk
      await syncPermissionsToClerk(localPermissions)
      return localPermissions
    }

    // Both exist - compare timestamps if available
    const localTimestamp = localStorage.getItem("finai-permissions-timestamp")
    const clerkTimestamp = (user?.privateMetadata as ClerkPermissionsMetadata)?.permissionsLastUpdated

    if (localTimestamp && clerkTimestamp) {
      const localDate = new Date(localTimestamp)
      const clerkDate = new Date(clerkTimestamp)
      
      // Use the more recent one
      if (localDate > clerkDate) {
        await syncPermissionsToClerk(localPermissions)
        return localPermissions
      } else {
        localStorage.setItem("finai-permissions", JSON.stringify(clerkPermissions))
        localStorage.setItem("finai-permissions-timestamp", clerkTimestamp)
        return clerkPermissions
      }
    }

    // Fallback: prefer Clerk data
    localStorage.setItem("finai-permissions", JSON.stringify(clerkPermissions))
    if (clerkTimestamp) {
      localStorage.setItem("finai-permissions-timestamp", clerkTimestamp)
    }
    return clerkPermissions
  }

  const updatePermissions = async (newPermissions: Permissions) => {
    setIsLoading(true)
    setSyncError(null)
    
    try {
      // Update local state immediately for responsiveness
      setPermissions(newPermissions)
      
      // Store in localStorage with timestamp
      const timestamp = new Date().toISOString()
      localStorage.setItem("finai-permissions", JSON.stringify(newPermissions))
      localStorage.setItem("finai-permissions-timestamp", timestamp)
      
      // Sync to Clerk metadata
      if (isSignedIn) {
        await syncPermissionsToClerk(newPermissions)
        
        // Map frontend permissions to backend format and update via API
        const backendPermissions = mapToBackendPermissions(newPermissions)
        await apiClient.updatePermissions(backendPermissions)
      }
    } catch (error) {
      const permissionError = error instanceof Error ? error : new Error('Failed to update permissions')
      console.error("Failed to update permissions:", permissionError)
      setSyncError(permissionError)
      
      // Keep local changes even if sync fails
      setPermissions(newPermissions)
      const timestamp = new Date().toISOString()
      localStorage.setItem("finai-permissions", JSON.stringify(newPermissions))
      localStorage.setItem("finai-permissions-timestamp", timestamp)
    } finally {
      setIsLoading(false)
    }
  }

  // Initialize permissions on mount and when user changes
  useEffect(() => {
    const initializePermissions = async () => {
      if (!isSignedIn) {
        // Load from localStorage only when not signed in
        const stored = localStorage.getItem("finai-permissions")
        if (stored) {
          try {
            setPermissions(JSON.parse(stored))
          } catch (error) {
            console.error("Failed to parse stored permissions:", error)
            setPermissions(defaultPermissions)
          }
        }
        return
      }

      if (!user) return

      try {
        setIsLoading(true)
        
        // Load from both sources
        const localStored = localStorage.getItem("finai-permissions")
        const localPermissions = localStored ? JSON.parse(localStored) : null
        const clerkPermissions = await loadPermissionsFromClerk()
        
        // Resolve conflicts and set final permissions
        const resolvedPermissions = await resolvePermissionConflicts(localPermissions, clerkPermissions)
        setPermissions(resolvedPermissions)
      } catch (error) {
        console.error("Failed to initialize permissions:", error)
        setSyncError(error instanceof Error ? error : new Error('Failed to initialize permissions'))
        
        // Fallback to localStorage or defaults
        const stored = localStorage.getItem("finai-permissions")
        if (stored) {
          try {
            setPermissions(JSON.parse(stored))
          } catch {
            setPermissions(defaultPermissions)
          }
        } else {
          setPermissions(defaultPermissions)
        }
      } finally {
        setIsLoading(false)
      }
    }

    initializePermissions()
  }, [isSignedIn, user?.id])

  if (!context) {
    return { 
      permissions, 
      updatePermissions, 
      isLoading, 
      syncError,
      clearSyncError: () => setSyncError(null)
    }
  }
  return context
}

export function PermissionsProvider({ children }: { children: React.ReactNode }) {
  const [permissions, setPermissions] = useState<Permissions>(defaultPermissions)
  const [isLoading, setIsLoading] = useState(false)
  const [syncError, setSyncError] = useState<Error | null>(null)
  const { getToken, isSignedIn } = useAuth()
  const { user } = useUser()

  // Set up API client with Clerk token getter
  useEffect(() => {
    if (getToken && isSignedIn) {
      apiClient.setTokenGetter(getToken)
    }
  }, [getToken, isSignedIn])

  // Sync permissions to Clerk metadata
  const syncPermissionsToClerk = async (newPermissions: Permissions): Promise<void> => {
    if (!user || !isSignedIn) return

    try {
      const metadata: ClerkPermissionsMetadata = {
        permissions: newPermissions,
        permissionsLastUpdated: new Date().toISOString(),
        permissionsVersion: '1.0.0'
      }

      await user.update({
        privateMetadata: {
          ...user.privateMetadata,
          ...metadata
        }
      })
    } catch (error) {
      console.error("Failed to sync permissions to Clerk:", error)
      throw error
    }
  }

  // Load permissions from Clerk metadata
  const loadPermissionsFromClerk = async (): Promise<Permissions | null> => {
    if (!user || !isSignedIn) return null

    try {
      const metadata = user.privateMetadata as ClerkPermissionsMetadata
      return metadata.permissions || null
    } catch (error) {
      console.error("Failed to load permissions from Clerk:", error)
      return null
    }
  }

  // Resolve conflicts between localStorage and Clerk metadata
  const resolvePermissionConflicts = async (
    localPermissions: Permissions | null,
    clerkPermissions: Permissions | null
  ): Promise<Permissions> => {
    // If no conflicts, use available data
    if (!localPermissions && !clerkPermissions) {
      return defaultPermissions
    }
    
    if (!localPermissions) {
      return clerkPermissions!
    }
    
    if (!clerkPermissions) {
      // Sync local to Clerk
      await syncPermissionsToClerk(localPermissions)
      return localPermissions
    }

    // Both exist - compare timestamps if available
    const localTimestamp = localStorage.getItem("finai-permissions-timestamp")
    const clerkTimestamp = (user?.privateMetadata as ClerkPermissionsMetadata)?.permissionsLastUpdated

    if (localTimestamp && clerkTimestamp) {
      const localDate = new Date(localTimestamp)
      const clerkDate = new Date(clerkTimestamp)
      
      // Use the more recent one
      if (localDate > clerkDate) {
        await syncPermissionsToClerk(localPermissions)
        return localPermissions
      } else {
        localStorage.setItem("finai-permissions", JSON.stringify(clerkPermissions))
        localStorage.setItem("finai-permissions-timestamp", clerkTimestamp)
        return clerkPermissions
      }
    }

    // Fallback: prefer Clerk data
    localStorage.setItem("finai-permissions", JSON.stringify(clerkPermissions))
    if (clerkTimestamp) {
      localStorage.setItem("finai-permissions-timestamp", clerkTimestamp)
    }
    return clerkPermissions
  }

  const updatePermissions = async (newPermissions: Permissions) => {
    setIsLoading(true)
    setSyncError(null)
    
    try {
      // Update local state immediately for responsiveness
      setPermissions(newPermissions)
      
      // Store in localStorage with timestamp
      const timestamp = new Date().toISOString()
      localStorage.setItem("finai-permissions", JSON.stringify(newPermissions))
      localStorage.setItem("finai-permissions-timestamp", timestamp)
      
      // Sync to Clerk metadata
      if (isSignedIn) {
        await syncPermissionsToClerk(newPermissions)
        
        // Map frontend permissions to backend format and update via API
        const backendPermissions = mapToBackendPermissions(newPermissions)
        await apiClient.updatePermissions(backendPermissions)
      }
    } catch (error) {
      const permissionError = error instanceof Error ? error : new Error('Failed to update permissions')
      console.error("Failed to update permissions:", permissionError)
      setSyncError(permissionError)
      
      // Keep local changes even if sync fails
      setPermissions(newPermissions)
      const timestamp = new Date().toISOString()
      localStorage.setItem("finai-permissions", JSON.stringify(newPermissions))
      localStorage.setItem("finai-permissions-timestamp", timestamp)
    } finally {
      setIsLoading(false)
    }
  }

  // Initialize permissions on mount and when user changes
  useEffect(() => {
    const initializePermissions = async () => {
      if (!isSignedIn) {
        // Load from localStorage only when not signed in
        const stored = localStorage.getItem("finai-permissions")
        if (stored) {
          try {
            setPermissions(JSON.parse(stored))
          } catch (error) {
            console.error("Failed to parse stored permissions:", error)
            setPermissions(defaultPermissions)
          }
        }
        return
      }

      if (!user) return

      try {
        setIsLoading(true)
        
        // Load from both sources
        const localStored = localStorage.getItem("finai-permissions")
        const localPermissions = localStored ? JSON.parse(localStored) : null
        const clerkPermissions = await loadPermissionsFromClerk()
        
        // Resolve conflicts and set final permissions
        const resolvedPermissions = await resolvePermissionConflicts(localPermissions, clerkPermissions)
        setPermissions(resolvedPermissions)
      } catch (error) {
        console.error("Failed to initialize permissions:", error)
        setSyncError(error instanceof Error ? error : new Error('Failed to initialize permissions'))
        
        // Fallback to localStorage or defaults
        const stored = localStorage.getItem("finai-permissions")
        if (stored) {
          try {
            setPermissions(JSON.parse(stored))
          } catch {
            setPermissions(defaultPermissions)
          }
        } else {
          setPermissions(defaultPermissions)
        }
      } finally {
        setIsLoading(false)
      }
    }

    initializePermissions()
  }, [isSignedIn, user?.id])

  const clearSyncError = () => setSyncError(null)

  return (
    <PermissionsContext.Provider value={{ 
      permissions, 
      updatePermissions, 
      isLoading, 
      syncError,
      clearSyncError 
    }}>
      {children}
    </PermissionsContext.Provider>
  )
}
