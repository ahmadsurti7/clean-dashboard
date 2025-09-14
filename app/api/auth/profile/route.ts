import { NextRequest, NextResponse } from 'next/server'
import { updateUserProfile } from '@/lib/auth'
import { withAuth, type AuthenticatedRequest } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

export const POST = withAuth(async (request: AuthenticatedRequest) => {
  try {
    const profile = await request.json()
    
    await updateUserProfile(profile)
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to update profile:', error)
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    )
  }
})