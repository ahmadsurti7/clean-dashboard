"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { AlertTriangle, RefreshCw, WifiOff, Shield, Clock } from "lucide-react"

interface AuthErrorBoundaryState {
  hasError: boolean
  error?: Error
  errorInfo?: React.ErrorInfo
  retryCount: number
  isRetrying: boolean
}

interface AuthErrorBoundaryProps {
  children: React.ReactNode
  fallback?: React.ComponentType<{ error: Error; retry: () => void }>
  maxRetries?: number
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void
}

// Error types for better categorization
export enum AuthErrorType {
  NETWORK = 'NETWORK',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  AUTHENTICATION = 'AUTHENTICATION',
  AUTHORIZATION = 'AUTHORIZATION',
  SESSION_EXPIRED = 'SESSION_EXPIRED',
  UNKNOWN = 'UNKNOWN'
}

// Enhanced error logging and monitoring
export class AuthErrorLogger {
  private static instance: AuthErrorLogger
  private errorQueue: Array<{ error: Error; timestamp: Date; context?: any }> = []
  private maxQueueSize = 50

  static getInstance(): AuthErrorLogger {
    if (!AuthErrorLogger.instance) {
      AuthErrorLogger.instance = new AuthErrorLogger()
    }
    return AuthErrorLogger.instance
  }

  logError(error: Error, context?: any) {
    const errorEntry = {
      error,
      timestamp: new Date(),
      context
    }

    // Add to queue
    this.errorQueue.push(errorEntry)
    
    // Keep queue size manageable
    if (this.errorQueue.length > this.maxQueueSize) {
      this.errorQueue.shift()
    }

    // Log to console with enhanced details
    console.error('Auth Error:', {
      message: error.message,
      stack: error.stack,
      timestamp: errorEntry.timestamp.toISOString(),
      context,
      type: this.categorizeError(error)
    })

    // In production, you would send this to your monitoring service
    if (typeof window !== 'undefined' && process.env.NODE_ENV === 'production') {
      this.sendToMonitoring(errorEntry)
    }
  }

  categorizeError(error: Error): AuthErrorType {
    const message = error.message.toLowerCase()
    
    if (message.includes('network') || message.includes('fetch')) {
      return AuthErrorType.NETWORK
    }
    if (message.includes('service unavailable') || message.includes('502') || message.includes('503')) {
      return AuthErrorType.SERVICE_UNAVAILABLE
    }
    if (message.includes('unauthorized') || message.includes('401')) {
      return AuthErrorType.AUTHENTICATION
    }
    if (message.includes('forbidden') || message.includes('403')) {
      return AuthErrorType.AUTHORIZATION
    }
    if (message.includes('session') || message.includes('token expired')) {
      return AuthErrorType.SESSION_EXPIRED
    }
    
    return AuthErrorType.UNKNOWN
  }

  private sendToMonitoring(errorEntry: { error: Error; timestamp: Date; context?: any }) {
    // Placeholder for monitoring service integration
    // In a real app, you'd send to services like Sentry, LogRocket, etc.
    try {
      // Example: Send to monitoring service
      // fetch('/api/monitoring/errors', {
      //   method: 'POST',
      //   body: JSON.stringify(errorEntry)
      // })
    } catch (monitoringError) {
      console.warn('Failed to send error to monitoring service:', monitoringError)
    }
  }

  getRecentErrors(): Array<{ error: Error; timestamp: Date; context?: any }> {
    return [...this.errorQueue].reverse()
  }
}

export class AuthErrorBoundary extends React.Component<
  AuthErrorBoundaryProps,
  AuthErrorBoundaryState
> {
  private errorLogger = AuthErrorLogger.getInstance()
  private retryTimeout?: NodeJS.Timeout

  constructor(props: AuthErrorBoundaryProps) {
    super(props)
    this.state = { 
      hasError: false,
      retryCount: 0,
      isRetrying: false
    }
  }

  static getDerivedStateFromError(error: Error): Partial<AuthErrorBoundaryState> {
    return {
      hasError: true,
      error,
    }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.errorLogger.logError(error, { errorInfo, component: 'AuthErrorBoundary' })
    
    this.setState({
      hasError: true,
      error,
      errorInfo,
    })

    // Call custom error handler if provided
    this.props.onError?.(error, errorInfo)
  }

  handleRetry = async () => {
    const maxRetries = this.props.maxRetries || 3
    
    if (this.state.retryCount >= maxRetries) {
      // Max retries reached, force page reload
      window.location.reload()
      return
    }

    this.setState({ isRetrying: true })

    try {
      // Wait a bit before retrying (exponential backoff)
      const delay = Math.min(1000 * Math.pow(2, this.state.retryCount), 10000)
      await new Promise(resolve => setTimeout(resolve, delay))

      this.setState({ 
        hasError: false, 
        error: undefined, 
        errorInfo: undefined,
        retryCount: this.state.retryCount + 1,
        isRetrying: false
      })
    } catch (retryError) {
      this.setState({ isRetrying: false })
      this.errorLogger.logError(
        retryError instanceof Error ? retryError : new Error('Retry failed'),
        { originalError: this.state.error }
      )
    }
  }

  componentWillUnmount() {
    if (this.retryTimeout) {
      clearTimeout(this.retryTimeout)
    }
  }

  getErrorIcon(errorType: AuthErrorType) {
    switch (errorType) {
      case AuthErrorType.NETWORK:
        return WifiOff
      case AuthErrorType.SERVICE_UNAVAILABLE:
        return Clock
      case AuthErrorType.AUTHENTICATION:
      case AuthErrorType.AUTHORIZATION:
        return Shield
      default:
        return AlertTriangle
    }
  }

  getErrorMessage(errorType: AuthErrorType) {
    switch (errorType) {
      case AuthErrorType.NETWORK:
        return "Network connection issue. Please check your internet connection."
      case AuthErrorType.SERVICE_UNAVAILABLE:
        return "Authentication service is temporarily unavailable. Please try again in a moment."
      case AuthErrorType.AUTHENTICATION:
        return "Authentication failed. Please sign in again."
      case AuthErrorType.AUTHORIZATION:
        return "You don't have permission to access this resource."
      case AuthErrorType.SESSION_EXPIRED:
        return "Your session has expired. Please sign in again."
      default:
        return "We encountered an issue with your authentication. This might be due to a network problem or a temporary service issue."
    }
  }

  render() {
    if (this.state.hasError) {
      const { fallback: Fallback } = this.props
      
      if (Fallback && this.state.error) {
        return <Fallback error={this.state.error} retry={this.handleRetry} />
      }

      const errorType = this.state.error ? this.errorLogger.categorizeError(this.state.error) : AuthErrorType.UNKNOWN
      const ErrorIcon = this.getErrorIcon(errorType)
      const errorMessage = this.getErrorMessage(errorType)
      const maxRetries = this.props.maxRetries || 3

      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <div className="max-w-md w-full text-center space-y-6">
            <div className="flex justify-center">
              <ErrorIcon className="h-16 w-16 text-destructive" />
            </div>
            
            <div className="space-y-2">
              <h1 className="text-2xl font-bold">Authentication Error</h1>
              <p className="text-muted-foreground">
                {errorMessage}
              </p>
            </div>

            {this.state.error && (
              <div className="bg-muted p-4 rounded-lg text-left">
                <p className="text-sm font-mono text-muted-foreground">
                  {this.state.error.message}
                </p>
                {this.state.retryCount > 0 && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Retry attempts: {this.state.retryCount}/{maxRetries}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-3">
              <Button 
                onClick={this.handleRetry} 
                className="w-full"
                disabled={this.state.isRetrying || this.state.retryCount >= maxRetries}
              >
                {this.state.isRetrying ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Retrying...
                  </>
                ) : this.state.retryCount >= maxRetries ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Reload Page
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Try Again ({maxRetries - this.state.retryCount} left)
                  </>
                )}
              </Button>
              
              {errorType === AuthErrorType.AUTHENTICATION || errorType === AuthErrorType.SESSION_EXPIRED ? (
                <Button 
                  variant="outline" 
                  onClick={() => window.location.href = '/sign-in'}
                  className="w-full"
                >
                  <Shield className="h-4 w-4 mr-2" />
                  Sign In Again
                </Button>
              ) : (
                <Button 
                  variant="outline" 
                  onClick={() => window.location.href = '/sign-in'}
                  className="w-full"
                >
                  Go to Sign In
                </Button>
              )}
            </div>

            <div className="text-xs text-muted-foreground space-y-1">
              <p>Error Type: {errorType}</p>
              <p>If this problem persists, please contact support.</p>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

// Hook to handle authentication errors in functional components
export function useAuthErrorHandler() {
  const errorLogger = React.useMemo(() => AuthErrorLogger.getInstance(), [])

  const handleAuthError = React.useCallback((error: Error, context?: any) => {
    errorLogger.logError(error, context)
    
    const errorType = errorLogger.categorizeError(error)
    
    // Handle different error types appropriately
    switch (errorType) {
      case AuthErrorType.AUTHENTICATION:
      case AuthErrorType.SESSION_EXPIRED:
        // Redirect to sign-in for auth errors
        window.location.href = '/sign-in'
        break
      
      case AuthErrorType.AUTHORIZATION:
        // Show unauthorized message but don't redirect
        console.warn('Authorization error - user lacks permissions')
        break
      
      case AuthErrorType.NETWORK:
        // For network errors, we might want to retry or show offline mode
        console.warn('Network error - connection issues detected')
        break
      
      case AuthErrorType.SERVICE_UNAVAILABLE:
        // Service unavailable - might recover on its own
        console.warn('Service unavailable - temporary issue')
        break
      
      default:
        // For unknown errors, re-throw to be handled by error boundary
        throw error
    }
  }, [errorLogger])

  const isAuthError = React.useCallback((error: Error): boolean => {
    const errorType = errorLogger.categorizeError(error)
    return [
      AuthErrorType.AUTHENTICATION,
      AuthErrorType.AUTHORIZATION,
      AuthErrorType.SESSION_EXPIRED
    ].includes(errorType)
  }, [errorLogger])

  return { 
    handleAuthError, 
    isAuthError,
    errorLogger 
  }
}

// Hook for monitoring authentication health
export function useAuthHealthMonitor() {
  const [healthStatus, setHealthStatus] = React.useState<'healthy' | 'degraded' | 'unavailable'>('healthy')
  const [lastCheck, setLastCheck] = React.useState<Date | null>(null)
  const errorLogger = React.useMemo(() => AuthErrorLogger.getInstance(), [])

  const checkAuthHealth = React.useCallback(async () => {
    try {
      // Simple health check - try to access a protected endpoint
      const response = await fetch('/api/auth/health', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      })
      
      if (response.ok) {
        setHealthStatus('healthy')
      } else if (response.status >= 500) {
        setHealthStatus('unavailable')
      } else {
        setHealthStatus('degraded')
      }
      
      setLastCheck(new Date())
    } catch (error) {
      errorLogger.logError(
        error instanceof Error ? error : new Error('Health check failed'),
        { context: 'health-monitor' }
      )
      setHealthStatus('unavailable')
      setLastCheck(new Date())
    }
  }, [errorLogger])

  // Periodic health checks
  React.useEffect(() => {
    checkAuthHealth()
    const interval = setInterval(checkAuthHealth, 30000) // Check every 30 seconds
    return () => clearInterval(interval)
  }, [checkAuthHealth])

  return {
    healthStatus,
    lastCheck,
    checkAuthHealth
  }
}