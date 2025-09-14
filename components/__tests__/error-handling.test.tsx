import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { AuthErrorBoundary, AuthErrorLogger, AuthErrorType } from '../auth-error-boundary'
import { ClerkServiceFallback } from '../clerk-service-fallback'

// Mock child component that can throw errors
function ThrowError({ shouldThrow = false, errorMessage = 'Test error' }) {
  if (shouldThrow) {
    throw new Error(errorMessage)
  }
  return <div>No error</div>
}

describe('AuthErrorBoundary', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Mock console.error to avoid noise in tests
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('renders children when no error occurs', () => {
    render(
      <AuthErrorBoundary>
        <ThrowError shouldThrow={false} />
      </AuthErrorBoundary>
    )

    expect(screen.getByText('No error')).toBeInTheDocument()
  })

  it('catches and displays authentication errors', () => {
    render(
      <AuthErrorBoundary>
        <ThrowError shouldThrow={true} errorMessage="Authentication failed" />
      </AuthErrorBoundary>
    )

    expect(screen.getByText('Authentication Error')).toBeInTheDocument()
    expect(screen.getByText('Authentication failed')).toBeInTheDocument()
  })

  it('shows retry button with correct retry count', () => {
    render(
      <AuthErrorBoundary maxRetries={3}>
        <ThrowError shouldThrow={true} />
      </AuthErrorBoundary>
    )

    const retryButton = screen.getByRole('button', { name: /try again/i })
    expect(retryButton).toBeInTheDocument()
    expect(retryButton).toHaveTextContent('Try Again (3 left)')
  })

  it('calls custom error handler when provided', () => {
    const mockErrorHandler = vi.fn()
    
    render(
      <AuthErrorBoundary onError={mockErrorHandler}>
        <ThrowError shouldThrow={true} errorMessage="Custom error" />
      </AuthErrorBoundary>
    )

    expect(mockErrorHandler).toHaveBeenCalledWith(
      expect.any(Error),
      expect.any(Object)
    )
  })

  it('uses custom fallback component when provided', () => {
    const CustomFallback = ({ error, retry }: { error: Error; retry: () => void }) => (
      <div>
        <span>Custom Error: {error.message}</span>
        <button onClick={retry}>Custom Retry</button>
      </div>
    )

    render(
      <AuthErrorBoundary fallback={CustomFallback}>
        <ThrowError shouldThrow={true} errorMessage="Fallback test" />
      </AuthErrorBoundary>
    )

    expect(screen.getByText('Custom Error: Fallback test')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Custom Retry' })).toBeInTheDocument()
  })
})

describe('AuthErrorLogger', () => {
  let logger: AuthErrorLogger

  beforeEach(() => {
    logger = AuthErrorLogger.getInstance()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('categorizes network errors correctly', () => {
    const networkError = new Error('Network request failed')
    const errorType = logger.categorizeError(networkError)
    expect(errorType).toBe(AuthErrorType.NETWORK)
  })

  it('categorizes authentication errors correctly', () => {
    const authError = new Error('Unauthorized access')
    const errorType = logger.categorizeError(authError)
    expect(errorType).toBe(AuthErrorType.AUTHENTICATION)
  })

  it('categorizes service unavailable errors correctly', () => {
    const serviceError = new Error('Service unavailable - 503')
    const errorType = logger.categorizeError(serviceError)
    expect(errorType).toBe(AuthErrorType.SERVICE_UNAVAILABLE)
  })

  it('logs errors with context', () => {
    const testError = new Error('Test error')
    const context = { userId: '123', action: 'login' }
    
    logger.logError(testError, context)
    
    expect(console.error).toHaveBeenCalledWith(
      'Auth Error:',
      expect.objectContaining({
        message: 'Test error',
        context,
        type: AuthErrorType.UNKNOWN
      })
    )
  })

  it('maintains error queue with size limit', () => {
    // Add more errors than the queue limit
    for (let i = 0; i < 60; i++) {
      logger.logError(new Error(`Error ${i}`))
    }

    const recentErrors = logger.getRecentErrors()
    expect(recentErrors.length).toBeLessThanOrEqual(50)
  })
})

describe('ClerkServiceFallback', () => {
  it('renders service unavailable message', () => {
    render(<ClerkServiceFallback />)
    
    expect(screen.getByText('Service Temporarily Unavailable')).toBeInTheDocument()
    expect(screen.getByText(/authentication service is currently experiencing issues/i)).toBeInTheDocument()
  })

  it('shows error details when error is provided', () => {
    const testError = new Error('Service connection failed')
    
    render(<ClerkServiceFallback error={testError} />)
    
    expect(screen.getByText('Service connection failed')).toBeInTheDocument()
  })

  it('calls retry handler when retry button is clicked', async () => {
    const mockRetry = vi.fn()
    
    render(<ClerkServiceFallback onRetry={mockRetry} />)
    
    const retryButton = screen.getByRole('button', { name: /try again/i })
    fireEvent.click(retryButton)
    
    expect(mockRetry).toHaveBeenCalled()
  })

  it('shows offline mode option when enabled', () => {
    render(<ClerkServiceFallback showOfflineMode={true} />)
    
    expect(screen.getByRole('button', { name: /continue in limited mode/i })).toBeInTheDocument()
  })

  it('enters offline mode when offline button is clicked', async () => {
    const mockLocalStorage = {
      setItem: vi.fn(),
      getItem: vi.fn(),
      removeItem: vi.fn()
    }
    Object.defineProperty(window, 'localStorage', { value: mockLocalStorage })

    render(<ClerkServiceFallback showOfflineMode={true} />)
    
    const offlineButton = screen.getByRole('button', { name: /continue in limited mode/i })
    fireEvent.click(offlineButton)
    
    await waitFor(() => {
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('clerk-offline-mode', 'true')
    })
  })
})

describe('Error Recovery Scenarios', () => {
  it('handles retry with exponential backoff', async () => {
    vi.useFakeTimers()
    
    const mockRetry = vi.fn()
    
    render(
      <AuthErrorBoundary maxRetries={2}>
        <ThrowError shouldThrow={true} />
      </AuthErrorBoundary>
    )

    const retryButton = screen.getByRole('button', { name: /try again/i })
    
    // First retry
    fireEvent.click(retryButton)
    
    // Fast-forward time to simulate delay
    vi.advanceTimersByTime(1000)
    
    await waitFor(() => {
      expect(screen.getByText(/try again \(1 left\)/i)).toBeInTheDocument()
    })

    vi.useRealTimers()
  })

  it('shows reload option after max retries', () => {
    render(
      <AuthErrorBoundary maxRetries={0}>
        <ThrowError shouldThrow={true} />
      </AuthErrorBoundary>
    )

    const reloadButton = screen.getByRole('button', { name: /reload page/i })
    expect(reloadButton).toBeInTheDocument()
  })

  it('displays appropriate error icons for different error types', () => {
    // Test network error icon
    render(
      <AuthErrorBoundary>
        <ThrowError shouldThrow={true} errorMessage="Network connection failed" />
      </AuthErrorBoundary>
    )

    // The component should render with appropriate error styling
    expect(screen.getByText('Authentication Error')).toBeInTheDocument()
  })
})