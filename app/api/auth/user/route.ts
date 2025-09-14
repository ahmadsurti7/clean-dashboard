import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { withAuth, type AuthenticatedRequest } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

export const GET = withAuth(async (request: AuthenticatedRequest) => {
  try {
    const user = await getCurrentUser()
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({ user })
  } catch (error) {
    console.error('Failed to get user:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve user data' },
      { status: 500 }
    )
  }
})