"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertTriangle, CheckCircle, RefreshCw, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface SyncStatusProps {
  error?: Error | null
  isLoading?: boolean
  onRetry?: () => void
  onDismiss?: () => void
  className?: string
}

export function SyncStatus({ 
  error, 
  isLoading, 
  onRetry, 
  onDismiss, 
  className 
}: SyncStatusProps) {
  if (!error && !isLoading) {
    return null
  }

  return (
    <Alert 
      variant={error ? "destructive" : "default"} 
      className={cn("mb-4", className)}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {isLoading ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : error ? (
            <AlertTriangle className="h-4 w-4" />
          ) : (
            <CheckCircle className="h-4 w-4" />
          )}
          
          <AlertDescription className="flex-1">
            {isLoading ? (
              "Syncing your data..."
            ) : error ? (
              <>
                <span className="font-medium">Sync Error:</span> {error.message}
              </>
            ) : (
              "Data synced successfully"
            )}
          </AlertDescription>
        </div>

        <div className="flex items-center space-x-2">
          {error && onRetry && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              disabled={isLoading}
            >
              <RefreshCw className={cn("h-3 w-3 mr-1", isLoading && "animate-spin")} />
              Retry
            </Button>
          )}
          
          {onDismiss && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onDismiss}
              disabled={isLoading}
            >
              <X className="h-3 w-3" />
            </Button>
          )}
        </div>
      </div>
    </Alert>
  )
}

// Hook to manage sync status state
export function useSyncStatus() {
  const [syncState, setSyncState] = React.useState<{
    isLoading: boolean
    error: Error | null
    lastSync: Date | null
  }>({
    isLoading: false,
    error: null,
    lastSync: null,
  })

  const startSync = React.useCallback(() => {
    setSyncState(prev => ({ ...prev, isLoading: true, error: null }))
  }, [])

  const completeSync = React.useCallback(() => {
    setSyncState(prev => ({ 
      ...prev, 
      isLoading: false, 
      error: null, 
      lastSync: new Date() 
    }))
  }, [])

  const failSync = React.useCallback((error: Error) => {
    setSyncState(prev => ({ ...prev, isLoading: false, error }))
  }, [])

  const clearError = React.useCallback(() => {
    setSyncState(prev => ({ ...prev, error: null }))
  }, [])

  return {
    ...syncState,
    startSync,
    completeSync,
    failSync,
    clearError,
  }
}