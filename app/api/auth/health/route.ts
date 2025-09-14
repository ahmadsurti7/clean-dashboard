import { NextRequest, NextResponse } from 'next/server'
import { auth, currentUser } from '@clerk/nextjs/server'

export async function GET(request: NextRequest) {
  try {
    // Check if Clerk service is responding
    const { userId } = await auth()
    
    // Basic health check - just verify Clerk is accessible
    const healthData = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'clerk-auth',
      authenticated: !!userId
    }

    // If user is authenticated, try to fetch user data to verify full functionality
    if (userId) {
      try {
        const user = await currentUser()
        healthData.authenticated = !!user
      } catch (userError) {
        // User fetch failed but auth worked - degraded service
        return NextResponse.json({
          ...healthData,
          status: 'degraded',
          message: 'Authentication working but user data access limited'
        }, { status: 200 })
      }
    }

    return NextResponse.json(healthData, { status: 200 })

  } catch (error) {
    console.error('Auth health check failed:', error)
    
    // Determine error type for better diagnostics
    let errorType = 'unknown'
    let statusCode = 503
    
    if (error instanceof Error) {
      const errorMessage = error.message.toLowerCase()
      
      if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
        errorType = 'network'
        statusCode = 502
      } else if (errorMessage.includes('timeout')) {
        errorType = 'timeout'
        statusCode = 504
      } else if (errorMessage.includes('service unavailable')) {
        errorType = 'service_unavailable'
        statusCode = 503
      }
    }

    return NextResponse.json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      service: 'clerk-auth',
      error: errorType,
      message: 'Authentication service is currently unavailable'
    }, { status: statusCode })
  }
}

// OPTIONS method for CORS preflight
export async function OPTIONS(request: NextRequest) {
  return NextResponse.json({}, { status: 200 })
}