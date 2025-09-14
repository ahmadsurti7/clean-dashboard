import { NextRequest, NextResponse } from 'next/server'
import { updateUserPreferences } from '@/lib/auth'
import { withAuth, type AuthenticatedRequest } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

export const POST = withAuth(async (request: AuthenticatedRequest) => {
  try {
    const preferences = await request.json()
    
    await updateUserPreferences(preferences)
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to update preferences:', error)
    return NextResponse.json(
      { error: 'Failed to update preferences' },
      { status: 500 }
    )
  }
})