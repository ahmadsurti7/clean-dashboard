import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@clerk/nextjs/server'
import { withAuth, type AuthenticatedRequest } from '@/lib/api-auth'
import { 
  getUserFinancialData, 
  generateAndStoreFinancialData, 
  refreshUserFinancialData,
  validateFinancialData,
  type FinancialData,
  type UserFinancialProfile 
} from '@/lib/migration'

export const dynamic = 'force-dynamic'

// GET - Retrieve user's financial data
export const GET = withAuth(async (request: AuthenticatedRequest) => {
  try {
    const user = await currentUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const financialData = await getUserFinancialData(user.id)

    if (!financialData) {
      return NextResponse.json(
        { error: 'Financial data not found' },
        { status: 404 }
      )
    }

    // Validate data before returning
    if (!validateFinancialData(financialData)) {
      console.error('Invalid financial data structure for user:', user.id)
      return NextResponse.json(
        { error: 'Invalid financial data structure' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: financialData
    })
  } catch (error) {
    console.error('Failed to get financial data:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve financial data' },
      { status: 500 }
    )
  }
})

// POST - Generate new financial data for user
export const POST = withAuth(async (request: AuthenticatedRequest) => {
  try {
    const user = await currentUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const body = await request.json()
    const { profile } = body as { profile?: UserFinancialProfile }

    // Validate profile if provided
    if (profile) {
      const validProfileTypes = ['conservative', 'balanced', 'aggressive']
      const validExperience = ['beginner', 'intermediate', 'advanced']
      
      if (!validProfileTypes.includes(profile.profileType)) {
        return NextResponse.json(
          { error: 'Invalid profile type' },
          { status: 400 }
        )
      }
      
      if (!validExperience.includes(profile.investmentExperience)) {
        return NextResponse.json(
          { error: 'Invalid investment experience' },
          { status: 400 }
        )
      }
      
      if (typeof profile.riskTolerance !== 'number' || 
          profile.riskTolerance < 1 || 
          profile.riskTolerance > 10) {
        return NextResponse.json(
          { error: 'Risk tolerance must be between 1 and 10' },
          { status: 400 }
        )
      }
    }

    const financialData = await generateAndStoreFinancialData(user.id, profile)

    if (!financialData) {
      return NextResponse.json(
        { error: 'Failed to generate financial data' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Financial data generated successfully',
      data: financialData
    })
  } catch (error) {
    console.error('Failed to generate financial data:', error)
    return NextResponse.json(
      { error: 'Failed to generate financial data' },
      { status: 500 }
    )
  }
})

// PUT - Refresh existing financial data
export const PUT = withAuth(async (request: AuthenticatedRequest) => {
  try {
    const user = await currentUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const body = await request.json()
    const { newProfile } = body as { newProfile?: UserFinancialProfile }

    // Validate new profile if provided
    if (newProfile) {
      const validProfileTypes = ['conservative', 'balanced', 'aggressive']
      const validExperience = ['beginner', 'intermediate', 'advanced']
      
      if (!validProfileTypes.includes(newProfile.profileType)) {
        return NextResponse.json(
          { error: 'Invalid profile type' },
          { status: 400 }
        )
      }
      
      if (!validExperience.includes(newProfile.investmentExperience)) {
        return NextResponse.json(
          { error: 'Invalid investment experience' },
          { status: 400 }
        )
      }
      
      if (typeof newProfile.riskTolerance !== 'number' || 
          newProfile.riskTolerance < 1 || 
          newProfile.riskTolerance > 10) {
        return NextResponse.json(
          { error: 'Risk tolerance must be between 1 and 10' },
          { status: 400 }
        )
      }
    }

    const refreshedData = await refreshUserFinancialData(user.id, newProfile)

    if (!refreshedData) {
      return NextResponse.json(
        { error: 'Failed to refresh financial data' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Financial data refreshed successfully',
      data: refreshedData
    })
  } catch (error) {
    console.error('Failed to refresh financial data:', error)
    return NextResponse.json(
      { error: 'Failed to refresh financial data' },
      { status: 500 }
    )
  }
})

// DELETE - Remove user's financial data (for privacy/GDPR compliance)
export const DELETE = withAuth(async (request: AuthenticatedRequest) => {
  try {
    const user = await currentUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Remove financial data from Clerk metadata
    const { clerkClient } = await import('@clerk/nextjs/server')
    const client = await clerkClient()
    
    const currentMetadata = user.privateMetadata as any
    
    // Remove financial data fields
    const { financialData, financialProfile, ...remainingMetadata } = currentMetadata
    
    // Update migration status to reflect removal
    const updatedMigrationStatus = {
      ...remainingMetadata.migrationStatus,
      financialDataGenerated: false,
      financialDataRemovedAt: new Date().toISOString()
    }

    await client.users.updateUserMetadata(user.id, {
      privateMetadata: {
        ...remainingMetadata,
        migrationStatus: updatedMigrationStatus
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Financial data removed successfully'
    })
  } catch (error) {
    console.error('Failed to remove financial data:', error)
    return NextResponse.json(
      { error: 'Failed to remove financial data' },
      { status: 500 }
    )
  }
})