import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

// Mock Clerk auth
vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn()
}))

const mockAuth = vi.mocked(await import('@clerk/nextjs/server')).auth

describe('API Route Security', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Chat API', () => {
    it('should require authentication', async () => {
      // Mock unauthenticated user
      mockAuth.mockResolvedValue({ userId: null })

      const { POST } = await import('../chat/route')
      const request = new NextRequest('http://localhost/api/chat', {
        method: 'POST',
        body: JSON.stringify({ message: 'test' })
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Authentication required' })
    })

    it('should allow authenticated requests', async () => {
      // Mock authenticated user
      mockAuth.mockResolvedValue({ userId: 'user-123' })

      const { POST } = await import('../chat/route')
      const request = new NextRequest('http://localhost/api/chat', {
        method: 'POST',
        body: JSON.stringify({ 
          message: 'test message',
          permissions: { assets: true }
        })
      })

      const response = await POST(request)
      
      // Should not return 401
      expect(response.status).not.toBe(401)
    })
  })

  describe('Data API', () => {
    it('should require authentication', async () => {
      // Mock unauthenticated user
      mockAuth.mockResolvedValue({ userId: null })

      const { GET } = await import('../data/route')
      const request = new NextRequest('http://localhost/api/data')

      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Authentication required' })
    })

    it('should allow authenticated requests', async () => {
      // Mock authenticated user
      mockAuth.mockResolvedValue({ userId: 'user-123' })

      const { GET } = await import('../data/route')
      const request = new NextRequest('http://localhost/api/data')

      const response = await GET(request)
      
      // Should not return 401
      expect(response.status).not.toBe(401)
    })
  })

  describe('Update Permissions API', () => {
    it('should require authentication', async () => {
      // Mock unauthenticated user
      mockAuth.mockResolvedValue({ userId: null })

      const { POST } = await import('../update-permissions/route')
      const request = new NextRequest('http://localhost/api/update-permissions', {
        method: 'POST',
        body: JSON.stringify({ assets: true, liabilities: false })
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Authentication required' })
    })

    it('should allow authenticated requests', async () => {
      // Mock authenticated user
      mockAuth.mockResolvedValue({ userId: 'user-123' })

      const { POST } = await import('../update-permissions/route')
      const request = new NextRequest('http://localhost/api/update-permissions', {
        method: 'POST',
        body: JSON.stringify({ 
          assets: true, 
          liabilities: false,
          transactions: true,
          epf: false,
          creditScore: true,
          investments: false
        })
      })

      const response = await POST(request)
      
      // Should not return 401
      expect(response.status).not.toBe(401)
    })
  })

  describe('Auth API Routes', () => {
    describe('Profile API', () => {
      it('should require authentication', async () => {
        // Mock unauthenticated user
        mockAuth.mockResolvedValue({ userId: null })

        const { POST } = await import('../auth/profile/route')
        const request = new NextRequest('http://localhost/api/auth/profile', {
          method: 'POST',
          body: JSON.stringify({ company: 'Test Corp' })
        })

        const response = await POST(request)
        const data = await response.json()

        expect(response.status).toBe(401)
        expect(data).toEqual({ error: 'Authentication required' })
      })
    })

    describe('User API', () => {
      it('should require authentication', async () => {
        // Mock unauthenticated user
        mockAuth.mockResolvedValue({ userId: null })

        const { GET } = await import('../auth/user/route')
        const request = new NextRequest('http://localhost/api/auth/user')

        const response = await GET(request)
        const data = await response.json()

        expect(response.status).toBe(401)
        expect(data).toEqual({ error: 'Authentication required' })
      })
    })

    describe('Preferences API', () => {
      it('should require authentication', async () => {
        // Mock unauthenticated user
        mockAuth.mockResolvedValue({ userId: null })

        const { POST } = await import('../auth/preferences/route')
        const request = new NextRequest('http://localhost/api/auth/preferences', {
          method: 'POST',
          body: JSON.stringify({ theme: 'dark' })
        })

        const response = await POST(request)
        const data = await response.json()

        expect(response.status).toBe(401)
        expect(data).toEqual({ error: 'Authentication required' })
      })
    })

    describe('Migration Status API', () => {
      it('should require authentication', async () => {
        // Mock unauthenticated user
        mockAuth.mockResolvedValue({ userId: null })

        const { GET } = await import('../auth/migration-status/route')
        const request = new NextRequest('http://localhost/api/auth/migration-status')

        const response = await GET(request)
        const data = await response.json()

        expect(response.status).toBe(401)
        expect(data).toEqual({ error: 'Authentication required' })
      })
    })
  })
})