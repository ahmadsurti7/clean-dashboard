"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { WifiOff, RefreshCw, Clock, AlertTriangle } from "lucide-react"

interface ClerkServiceFallbackProps {
  error?: Error
  onRetry?: () => void
  showOfflineMode?: boolean
}

export function ClerkServiceFallback({ 
  error, 
  onRetry, 
  showOfflineMode = false 
}: ClerkServiceFallbackProps) {
  const [isRetrying, setIsRetrying] = React.useState(false)
  const [offlineMode, setOfflineMode] = React.useState(false)

  const handleRetry = async () => {
    if (!onRetry) return
    
    setIsRetrying(true)
    try {
      await onRetry()
    } finally {
      setIsRetrying(false)
    }
  }

  const handleOfflineMode = () => {
    setOfflineMode(true)
    // Store offline mode preference
    localStorage.setItem('clerk-offline-mode', 'true')
  }

  if (offlineMode) {
    return <OfflineModeUI />
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-lg w-full space-y-6">
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <WifiOff className="h-16 w-16 text-muted-foreground" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-2xl font-bold">Service Temporarily Unavailable</h1>
            <p className="text-muted-foreground">
              The authentication service is currently experiencing issues. 
              We're working to resolve this as quickly as possible.
            </p>
          </div>
        </div>

        {error && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription className="font-mono text-sm">
              {error.message}
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-3">
          <Button 
            onClick={handleRetry} 
            className="w-full"
            disabled={isRetrying}
          >
            {isRetrying ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Checking Service...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </>
            )}
          </Button>

          {showOfflineMode && (
            <Button 
              variant="outline" 
              onClick={handleOfflineMode}
              className="w-full"
            >
              <Clock className="h-4 w-4 mr-2" />
              Continue in Limited Mode
            </Button>
          )}
        </div>

        <div className="text-center space-y-2">
          <p className="text-sm text-muted-foreground">
            Status updates will be posted on our status page
          </p>
          <div className="flex justify-center space-x-4 text-xs">
            <span className="flex items-center">
              <div className="w-2 h-2 bg-red-500 rounded-full mr-1"></div>
              Service Disrupted
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

function OfflineModeUI() {
  const handleExitOfflineMode = () => {
    localStorage.removeItem('clerk-offline-mode')
    window.location.reload()
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Offline mode banner */}
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border-b border-yellow-200 dark:border-yellow-800">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <WifiOff className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
              <span className="text-sm text-yellow-800 dark:text-yellow-200">
                Limited Mode: Authentication service unavailable. Some features may not work.
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleExitOfflineMode}
              className="text-yellow-800 dark:text-yellow-200 hover:bg-yellow-100 dark:hover:bg-yellow-800/30"
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              Retry
            </Button>
          </div>
        </div>
      </div>

      {/* Limited functionality content */}
      <div className="flex items-center justify-center min-h-[calc(100vh-60px)] p-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold">Limited Mode Active</h1>
            <p className="text-muted-foreground">
              You're currently using the application in limited mode due to authentication 
              service issues. Some features may be unavailable.
            </p>
          </div>

          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Your data and preferences are stored locally and will sync when the service is restored.
            </AlertDescription>
          </Alert>

          <div className="space-y-3">
            <Button onClick={handleExitOfflineMode} className="w-full">
              <RefreshCw className="h-4 w-4 mr-2" />
              Check Service Status
            </Button>
            
            <Button variant="outline" className="w-full" disabled>
              <Clock className="h-4 w-4 mr-2" />
              Limited Features Available
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Hook to manage offline mode state
export function useOfflineMode() {
  const [isOffline, setIsOffline] = React.useState(false)

  React.useEffect(() => {
    const offlineMode = localStorage.getItem('clerk-offline-mode')
    setIsOffline(offlineMode === 'true')
  }, [])

  const enableOfflineMode = React.useCallback(() => {
    localStorage.setItem('clerk-offline-mode', 'true')
    setIsOffline(true)
  }, [])

  const disableOfflineMode = React.useCallback(() => {
    localStorage.removeItem('clerk-offline-mode')
    setIsOffline(false)
  }, [])

  return {
    isOffline,
    enableOfflineMode,
    disableOfflineMode
  }
}