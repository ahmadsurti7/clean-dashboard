import { NextRequest, NextResponse } from 'next/server'
import { currentUser, clerkClient } from '@clerk/nextjs/server'
import { withAuth, type AuthenticatedRequest } from '@/lib/api-auth'
import type { Permissions, BackendPermissions } from '@/hooks/use-permissions'

export const dynamic = 'force-dynamic'

// Interface for Clerk permissions metadata
interface ClerkPermissionsMetadata {
  permissions?: Permissions
  permissionsLastUpdated?: string
  permissionsVersion?: string
}

// Map backend permissions to frontend format
function mapToFrontendPermissions(backendPermissions: BackendPermissions): Permissions {
  return {
    assets: backendPermissions.assets,
    liabilities: backendPermissions.liabilities,
    transactions: backendPermissions.transactions,
    epf: backendPermissions.epf_retirement,
    creditScore: backendPermissions.credit_score,
    investments: backendPermissions.investments,
  }
}

// Map frontend permissions to backend format
function mapToBackendPermissions(frontendPermissions: Permissions): BackendPermissions {
  return {
    assets: frontendPermissions.assets,
    liabilities: frontendPermissions.liabilities,
    transactions: frontendPermissions.transactions,
    epf_retirement: frontendPermissions.epf,
    credit_score: frontendPermissions.creditScore,
    investments: frontendPermissions.investments,
  }
}

// GET - Retrieve user permissions from Clerk metadata
export const GET = withAuth(async (request: AuthenticatedRequest) => {
  try {
    const user = await currentUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const metadata = user.privateMetadata as ClerkPermissionsMetadata
    const permissions = metadata.permissions

    if (!permissions) {
      // Return default permissions if none are set
      const defaultPermissions: Permissions = {
        assets: true,
        liabilities: true,
        transactions: true,
        epf: false,
        creditScore: false,
        investments: true,
      }

      return NextResponse.json({
        permissions: defaultPermissions,
        lastUpdated: null,
        version: '1.0.0'
      })
    }

    return NextResponse.json({
      permissions,
      lastUpdated: metadata.permissionsLastUpdated,
      version: metadata.permissionsVersion || '1.0.0'
    })
  } catch (error) {
    console.error('Failed to get permissions:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve permissions' },
      { status: 500 }
    )
  }
})

// POST - Update user permissions in Clerk metadata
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
    
    // Handle both frontend and backend permission formats
    let permissions: Permissions
    
    if ('epf_retirement' in body || 'credit_score' in body) {
      // Backend format - convert to frontend
      permissions = mapToFrontendPermissions(body as BackendPermissions)
    } else {
      // Frontend format - use directly
      permissions = body as Permissions
    }

    // Validate permissions structure
    const requiredFields = ['assets', 'liabilities', 'transactions', 'epf', 'creditScore', 'investments']
    for (const field of requiredFields) {
      if (typeof permissions[field as keyof Permissions] !== 'boolean') {
        return NextResponse.json(
          { error: `Invalid permission field: ${field}` },
          { status: 400 }
        )
      }
    }

    // Update Clerk metadata
    const client = await clerkClient()
    const currentMetadata = user.privateMetadata as ClerkPermissionsMetadata
    
    const updatedMetadata: ClerkPermissionsMetadata = {
      permissions,
      permissionsLastUpdated: new Date().toISOString(),
      permissionsVersion: '1.0.0'
    }

    await client.users.updateUserMetadata(user.id, {
      privateMetadata: {
        ...currentMetadata,
        ...updatedMetadata
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Permissions updated successfully',
      permissions,
      lastUpdated: updatedMetadata.permissionsLastUpdated
    })
  } catch (error) {
    console.error('Failed to update permissions:', error)
    return NextResponse.json(
      { error: 'Failed to update permissions' },
      { status: 500 }
    )
  }
})

// PUT - Sync permissions between localStorage and Clerk (conflict resolution)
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
    const { localPermissions, localTimestamp } = body

    // Get current Clerk permissions
    const metadata = user.privateMetadata as ClerkPermissionsMetadata
    const clerkPermissions = metadata.permissions
    const clerkTimestamp = metadata.permissionsLastUpdated

    let resolvedPermissions: Permissions
    let source: 'local' | 'clerk' | 'default'

    // Conflict resolution logic
    if (!localPermissions && !clerkPermissions) {
      // No permissions in either location - use defaults
      resolvedPermissions = {
        assets: true,
        liabilities: true,
        transactions: true,
        epf: false,
        creditScore: false,
        investments: true,
      }
      source = 'default'
    } else if (!localPermissions) {
      // Only Clerk has permissions
      resolvedPermissions = clerkPermissions!
      source = 'clerk'
    } else if (!clerkPermissions) {
      // Only local has permissions - sync to Clerk
      resolvedPermissions = localPermissions
      source = 'local'
      
      // Update Clerk with local permissions
      const client = await clerkClient()
      await client.users.updateUserMetadata(user.id, {
        privateMetadata: {
          ...metadata,
          permissions: localPermissions,
          permissionsLastUpdated: new Date().toISOString(),
          permissionsVersion: '1.0.0'
        }
      })
    } else {
      // Both exist - use timestamp to resolve
      if (localTimestamp && clerkTimestamp) {
        const localDate = new Date(localTimestamp)
        const clerkDate = new Date(clerkTimestamp)
        
        if (localDate > clerkDate) {
          // Local is newer
          resolvedPermissions = localPermissions
          source = 'local'
          
          // Update Clerk with local permissions
          const client = await clerkClient()
          await client.users.updateUserMetadata(user.id, {
            privateMetadata: {
              ...metadata,
              permissions: localPermissions,
              permissionsLastUpdated: new Date().toISOString(),
              permissionsVersion: '1.0.0'
            }
          })
        } else {
          // Clerk is newer or equal
          resolvedPermissions = clerkPermissions
          source = 'clerk'
        }
      } else {
        // No timestamps - prefer Clerk
        resolvedPermissions = clerkPermissions
        source = 'clerk'
      }
    }

    return NextResponse.json({
      success: true,
      permissions: resolvedPermissions,
      source,
      lastUpdated: source === 'clerk' ? clerkTimestamp : new Date().toISOString()
    })
  } catch (error) {
    console.error('Failed to sync permissions:', error)
    return NextResponse.json(
      { error: 'Failed to sync permissions' },
      { status: 500 }
    )
  }
})