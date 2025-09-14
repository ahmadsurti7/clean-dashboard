"use client"

import { useSearchParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ClerkServiceFallback } from '@/components/clerk-service-fallback'
import { useAuthHealthMonitor } from '@/components/auth-error-boundary'

export default function AuthFallbackPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { healthStatus, checkAuthHealth } = useAuthHealthMonitor()
  
  const [error, setError] = useState<Error | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const maxRetries = 3

  const errorType = searchParams.get('error')
  const returnUrl = searchParams.get('returnUrl') || '/'

  useEffect(() => {
    // Set error based on URL parameters
    if (errorType === 'service_unavailable') {
      setError(new Error('Authentication service is temporarily unavailable'))
    } else if (errorType === 'unexpected') {
      setError(new Error('An unexpected authentication error occurred'))
    }
  }, [errorType])

  const handleRetry = async () => {
    if (retryCount >= maxRetries) {
      // Force page reload after max retries
      window.location.href = returnUrl
      return
    }

    try {
      setRetryCount(prev => prev + 1)
      
      // Check if auth service is healthy
      await checkAuthHealth()
      
      // Wait a moment for the health check
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      if (healthStatus === 'healthy') {
        // Service is back up, redirect to original destination
        router.push(returnUrl)
      } else {
        // Still having issues, show error
        setError(new Error('Service is still experiencing issues. Please try again in a moment.'))
      }
    } catch (retryError) {
      setError(retryError instanceof Error ? retryError : new Error('Retry failed'))
    }
  }

  return (
    <ClerkServiceFallback
      error={error || undefined}
      onRetry={handleRetry}
      showOfflineMode={retryCount >= 2} // Show offline mode after 2 failed retries
    />
  )
}