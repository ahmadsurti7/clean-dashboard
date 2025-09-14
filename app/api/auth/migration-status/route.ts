import { NextRequest, NextResponse } from 'next/server'
import { checkUserMigrationStatus } from '@/lib/auth'
import { withAuth, type AuthenticatedRequest } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

export const GET = withAuth(async (request: AuthenticatedRequest) => {
  try {
    const migrationStatus = await checkUserMigrationStatus()
    
    return NextResponse.json({ migrationStatus })
  } catch (error) {
    console.error('Failed to check migration status:', error)
    return NextResponse.json(
      { error: 'Failed to check migration status' },
      { status: 500 }
    )
  }
})