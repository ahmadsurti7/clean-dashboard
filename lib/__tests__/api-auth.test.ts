import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUserId, validateAuthentication, createUnauthorizedResponse, createForbiddenResponse } from '../api-auth'

// Mock Clerk auth
vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn()
}))

const mockAuth = vi.mocked(await import('@clerk/nextjs/server')).auth

describe('API Authentication', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Response helpers', () => {
    it('should create unauthorized response with default message', () => {
      const response = createUnauthorizedResponse()
      
      expect(response.status).toBe(401)
    })

    it('should create unauthorized response with custom message', () => {
      const response = createUnauthorizedResponse('Custom auth message')
      
      expect(response.status).toBe(401)
    })

    it('should create forbidden response with default message', () => {
      const response = createForbiddenResponse()
      
      expect(response.status).toBe(403)
    })

    it('should create forbidden response with custom message', () => {
      const response = createForbiddenResponse('Custom forbidden message')
      
      expect(response.status).toBe(403)
    })
  })

  describe('getAuthenticatedUserId', () => {
    it('should return user ID for authenticated user', async () => {
      mockAuth.mockResolvedValue({ userId: 'user-456' })

      const userId = await getAuthenticatedUserId()

      expect(userId).toBe('user-456')
    })

    it('should return null for unauthenticated user', async () => {
      mockAuth.mockResolvedValue({ userId: null })

      const userId = await getAuthenticatedUserId()

      expect(userId).toBeNull()
    })

    it('should return null on authentication error', async () => {
      mockAuth.mockRejectedValue(new Error('Auth error'))

      const userId = await getAuthenticatedUserId()

      expect(userId).toBeNull()
    })
  })

  describe('validateAuthentication', () => {
    it('should return success for authenticated user', async () => {
      mockAuth.mockResolvedValue({ userId: 'user-789' })

      const result = await validateAuthentication()

      expect(result).toEqual({
        success: true,
        userId: 'user-789'
      })
    })

    it('should return error for unauthenticated user', async () => {
      mockAuth.mockResolvedValue({ userId: null })

      const result = await validateAuthentication()

      expect(result).toEqual({
        success: false,
        error: 'No authentication token provided'
      })
    })

    it('should return error on authentication failure', async () => {
      mockAuth.mockRejectedValue(new Error('Invalid token'))

      const result = await validateAuthentication()

      expect(result).toEqual({
        success: false,
        error: 'Invalid authentication token'
      })
    })
  })
})