/**
 * Integration tests for permissions API endpoints
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { NextRequest } from 'next/server'

// Mock Clerk functions
const mockCurrentUser = vi.fn()
const mockClerkClient = vi.fn()
const mockUpdateUserMetadata = vi.fn()

// Mock modules before importing
vi.mock('@clerk/nextjs/server', () => ({
  currentUser: () => mockCurrentUser(),
  clerkClient: () => mockClerkClient()
}))

vi.mock('@/lib/api-auth', () => ({
  withAuth: (handler: any) => handler
}))

// Import after mocking
const { GET, POST, PUT } = await import('../permissions/route')

// Mock user data
const mockUser = {
  id: 'user_test123',
  privateMetadata: {},
}

beforeEach(() => {
  vi.clearAllMocks()
  mockCurrentUser.mockResolvedValue(mockUser)
  mockClerkClient.mockResolvedValue({
    users: {
      updateUserMetadata: mockUpdateUserMetadata
    }
  })
  mockUpdateUserMetadata.mockResolvedValue(undefined)
})

describe('Permissions API', () => {
  describe('GET /api/permissions', () => {
    it('should return default permissions when none are set', async () => {
      mockUser.privateMetadata = {}
      
      const request = new NextRequest('http://localhost/api/permissions')
      const response = await GET(request as any)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toHaveProperty('permissions')
      expect(data.permissions).toEqual({
        assets: true,
        liabilities: true,
        transactions: true,
        epf: false,
        creditScore: false,
        investments: true,
      })
      expect(data.lastUpdated).toBeNull()
      expect(data.version).toBe('1.0.0')
    })

    it('should return stored permissions when they exist', async () => {
      const storedPermissions = {
        assets: false,
        liabilities: true,
        transactions: false,
        epf: true,
        creditScore: true,
        investments: false,
      }

      mockUser.privateMetadata = {
        permissions: storedPermissions,
        permissionsLastUpdated: '2024-01-01T00:00:00.000Z',
        permissionsVersion: '1.0.0'
      }
      
      const request = new NextRequest('http://localhost/api/permissions')
      const response = await GET(request as any)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.permissions).toEqual(storedPermissions)
      expect(data.lastUpdated).toBe('2024-01-01T00:00:00.000Z')
      expect(data.version).toBe('1.0.0')
    })

    it('should handle user not found', async () => {
      mockCurrentUser.mockResolvedValue(null)
      
      const request = new NextRequest('http://localhost/api/permissions')
      const response = await GET(request as any)
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('User not found')
    })
  })

  describe('POST /api/permissions', () => {
    it('should update permissions with frontend format', async () => {
      const newPermissions = {
        assets: false,
        liabilities: true,
        transactions: false,
        epf: true,
        creditScore: true,
        investments: false,
      }

      const request = new NextRequest('http://localhost/api/permissions', {
        method: 'POST',
        body: JSON.stringify(newPermissions)
      })
      
      const response = await POST(request as any)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.permissions).toEqual(newPermissions)
      expect(mockUpdateUserMetadata).toHaveBeenCalledWith(
        'user_test123',
        expect.objectContaining({
          privateMetadata: expect.objectContaining({
            permissions: newPermissions,
            permissionsLastUpdated: expect.any(String),
            permissionsVersion: '1.0.0'
          })
        })
      )
    })

    it('should update permissions with backend format', async () => {
      const backendPermissions = {
        assets: false,
        liabilities: true,
        transactions: false,
        epf_retirement: true,
        credit_score: true,
        investments: false,
      }

      const expectedFrontendPermissions = {
        assets: false,
        liabilities: true,
        transactions: false,
        epf: true,
        creditScore: true,
        investments: false,
      }

      const request = new NextRequest('http://localhost/api/permissions', {
        method: 'POST',
        body: JSON.stringify(backendPermissions)
      })
      
      const response = await POST(request as any)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.permissions).toEqual(expectedFrontendPermissions)
    })

    it('should validate permissions structure', async () => {
      const invalidPermissions = {
        assets: 'true', // Should be boolean
        liabilities: true,
        transactions: 1, // Should be boolean
        epf: false,
        creditScore: null, // Should be boolean
        investments: undefined // Should be boolean
      }

      const request = new NextRequest('http://localhost/api/permissions', {
        method: 'POST',
        body: JSON.stringify(invalidPermissions)
      })
      
      const response = await POST(request as any)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toContain('Invalid permission field')
    })

    it('should handle Clerk API errors', async () => {
      mockUpdateUserMetadata.mockRejectedValue(new Error('Clerk API error'))

      const permissions = {
        assets: true,
        liabilities: true,
        transactions: true,
        epf: false,
        creditScore: false,
        investments: true,
      }

      const request = new NextRequest('http://localhost/api/permissions', {
        method: 'POST',
        body: JSON.stringify(permissions)
      })
      
      const response = await POST(request as any)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to update permissions')
    })
  })

  describe('PUT /api/permissions (sync)', () => {
    it('should resolve conflicts using timestamps', async () => {
      const localPermissions = {
        assets: false,
        liabilities: true,
        transactions: false,
        epf: true,
        creditScore: true,
        investments: false,
      }

      const clerkPermissions = {
        assets: true,
        liabilities: false,
        transactions: true,
        epf: false,
        creditScore: false,
        investments: true,
      }

      mockUser.privateMetadata = {
        permissions: clerkPermissions,
        permissionsLastUpdated: '2024-01-01T00:00:00.000Z'
      }

      const request = new NextRequest('http://localhost/api/permissions', {
        method: 'PUT',
        body: JSON.stringify({
          localPermissions,
          localTimestamp: '2024-01-02T00:00:00.000Z' // Newer than Clerk
        })
      })
      
      const response = await PUT(request as any)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.permissions).toEqual(localPermissions)
      expect(data.source).toBe('local')
      
      // Should update Clerk with local permissions
      expect(mockUpdateUserMetadata).toHaveBeenCalled()
    })

    it('should prefer Clerk when local timestamp is older', async () => {
      const localPermissions = {
        assets: false,
        liabilities: true,
        transactions: false,
        epf: true,
        creditScore: true,
        investments: false,
      }

      const clerkPermissions = {
        assets: true,
        liabilities: false,
        transactions: true,
        epf: false,
        creditScore: false,
        investments: true,
      }

      mockUser.privateMetadata = {
        permissions: clerkPermissions,
        permissionsLastUpdated: '2024-01-02T00:00:00.000Z'
      }

      const request = new NextRequest('http://localhost/api/permissions', {
        method: 'PUT',
        body: JSON.stringify({
          localPermissions,
          localTimestamp: '2024-01-01T00:00:00.000Z' // Older than Clerk
        })
      })
      
      const response = await PUT(request as any)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.permissions).toEqual(clerkPermissions)
      expect(data.source).toBe('clerk')
      
      // Should not update Clerk
      expect(mockUpdateUserMetadata).not.toHaveBeenCalled()
    })

    it('should sync local to Clerk when Clerk is empty', async () => {
      const localPermissions = {
        assets: false,
        liabilities: true,
        transactions: false,
        epf: true,
        creditScore: true,
        investments: false,
      }

      mockUser.privateMetadata = {} // No permissions in Clerk

      const request = new NextRequest('http://localhost/api/permissions', {
        method: 'PUT',
        body: JSON.stringify({
          localPermissions,
          localTimestamp: '2024-01-01T00:00:00.000Z'
        })
      })
      
      const response = await PUT(request as any)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.permissions).toEqual(localPermissions)
      expect(data.source).toBe('local')
      
      // Should update Clerk with local permissions
      expect(mockUpdateUserMetadata).toHaveBeenCalled()
    })

    it('should return defaults when both are empty', async () => {
      mockUser.privateMetadata = {} // No permissions in Clerk

      const request = new NextRequest('http://localhost/api/permissions', {
        method: 'PUT',
        body: JSON.stringify({
          localPermissions: null,
          localTimestamp: null
        })
      })
      
      const response = await PUT(request as any)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.permissions).toEqual({
        assets: true,
        liabilities: true,
        transactions: true,
        epf: false,
        creditScore: false,
        investments: true,
      })
      expect(data.source).toBe('default')
    })
  })
})