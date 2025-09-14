import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'

interface ErrorReport {
  message: string
  stack?: string
  timestamp: string
  context?: any
  userAgent?: string
  url?: string
  userId?: string
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth()
    const errorData: ErrorReport = await request.json()
    
    // Validate required fields
    if (!errorData.message || !errorData.timestamp) {
      return NextResponse.json(
        { error: 'Missing required fields: message, timestamp' },
        { status: 400 }
      )
    }

    // Enhance error data with request context
    const enhancedError: ErrorReport = {
      ...errorData,
      userId: userId || 'anonymous',
      userAgent: request.headers.get('user-agent') || 'unknown',
      url: request.headers.get('referer') || 'unknown',
      timestamp: errorData.timestamp || new Date().toISOString()
    }

    // Log error (in production, you'd send to monitoring service)
    console.error('Client error reported:', {
      ...enhancedError,
      severity: 'error',
      source: 'client'
    })

    // In production, send to monitoring services like:
    // - Sentry: Sentry.captureException()
    // - LogRocket: LogRocket.captureException()
    // - DataDog: logger.error()
    // - Custom analytics service

    // For now, we'll just acknowledge receipt
    return NextResponse.json({
      success: true,
      message: 'Error report received',
      reportId: `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    }, { status: 200 })

  } catch (error) {
    console.error('Failed to process error report:', error)
    
    return NextResponse.json({
      error: 'Failed to process error report',
      message: 'Internal server error'
    }, { status: 500 })
  }
}

// GET endpoint to retrieve error statistics (for admin/debugging)
export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth()
    
    // Only allow authenticated users to view error stats
    if (!userId) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // In a real implementation, you'd query your error storage
    // For now, return mock statistics
    const errorStats = {
      totalErrors: 0,
      recentErrors: [],
      errorTypes: {
        authentication: 0,
        network: 0,
        service_unavailable: 0,
        unknown: 0
      },
      lastUpdated: new Date().toISOString()
    }

    return NextResponse.json(errorStats, { status: 200 })

  } catch (error) {
    console.error('Failed to retrieve error statistics:', error)
    
    return NextResponse.json({
      error: 'Failed to retrieve error statistics',
      message: 'Internal server error'
    }, { status: 500 })
  }
}