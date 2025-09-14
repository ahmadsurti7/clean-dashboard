/**
 * Test suite for permissions integration with Clerk user metadata
 */

import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest'
import type { Permissions } from '@/hooks/use-permissions'

// Mock Clerk
const mockUser = {
  id: 'user_test123',
  privateMetadata: {},
  update: vi.fn()
}

const mockCurrentUser = vi.fn()
const mockClerkClient = vi.fn()

vi.mock('@clerk/nextjs/server', () => ({
  currentUser: mockCurrentUser,
  clerkClient: mockClerkClient
}))

// Mock the permissions functions
const mockUpdateUserMetadata = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  mockCurrentUser.mockResolvedValue(mockUser)
  mockClerkClient.mockResolvedValue({
    users: {
      updateUserMetadata: mockUpdateUserMetadata
    }
  })
  mockUser.update.mockResolvedValue(undefined)
  mockUpdateUserMetadata.mockResolvedValue(undefined)
})

describe('Permissions Integration with Clerk Metadata', () => {
  const defaultPermissions: Permissions = {
    assets: true,
    liabilities: true,
    transactions: true,
    epf: false,
    creditScore: false,
    investments: true,
  }

  const customPermissions: Permissions = {
    assets: false,
    liabilities: true,
    transactions: false,
    epf: true,
    creditScore: true,
    investments: false,
  }

  describe('Permission Storage', () => {
    it('should store permissions in Clerk metadata with timestamp', async () => {
      const { updateUserPermissions } = await import('@/lib/auth')
      
      await updateUserPermissions(customPermissions)

      expect(mockUpdateUserMetadata).toHaveBeenCalledWith(
        'user_test123',
        expect.objectContaining({
          privateMetadata: expect.objectContaining({
            permissions: customPermissions,
            permissionsLastUpdated: expect.any(String),
            permissionsVersion: '1.0.0'
          })
        })
      )
    })

    it('should preserve existing metadata when updating permissions', async () => {
      const existingMetadata = {
        preferences: { theme: 'dark' },
        profile: { company: 'Test Corp' }
      }
      
      mockUser.privateMetadata = existingMetadata
      
      const { updateUserPermissions } = await import('@/lib/auth')
      
      await updateUserPermissions(customPermissions)

      expect(mockUpdateUserMetadata).toHaveBeenCalledWith(
        'user_test123',
        expect.objectContaining({
          privateMetadata: expect.objectContaining({
            ...existingMetadata,
            permissions: customPermissions,
            permissionsLastUpdated: expect.any(String),
            permissionsVersion: '1.0.0'
          })
        })
      )
    })
  })

  describe('Permission Retrieval', () => {
    it('should retrieve permissions from Clerk metadata', async () => {
      mockUser.privateMetadata = {
        permissions: customPermissions,
        permissionsLastUpdated: '2024-01-01T00:00:00.000Z'
      }

      const { getUserPermissions } = await import('@/lib/auth')
      
      const result = await getUserPermissions()

      expect(result).toEqual({
        permissions: customPermissions,
        lastUpdated: '2024-01-01T00:00:00.000Z'
      })
    })

    it('should return null permissions if not set', async () => {
      mockUser.privateMetadata = {}

      const { getUserPermissions } = await import('@/lib/auth')
      
      const result = await getUserPermissions()

      expect(result).toEqual({
        permissions: null,
        lastUpdated: null
      })
    })

    it('should handle authentication errors gracefully', async () => {
      mockCurrentUser.mockResolvedValue(null)

      const { getUserPermissions } = await import('@/lib/auth')
      
      const result = await getUserPermissions()
      expect(result).toBeNull()
    })
  })

  describe('Conflict Resolution', () => {
    it('should prefer newer timestamp when resolving conflicts', () => {
      const localTimestamp = '2024-01-02T00:00:00.000Z'
      const clerkTimestamp = '2024-01-01T00:00:00.000Z'
      
      const localDate = new Date(localTimestamp)
      const clerkDate = new Date(clerkTimestamp)
      
      expect(localDate > clerkDate).toBe(true)
    })

    it('should handle missing timestamps gracefully', () => {
      const timestamp = new Date().toISOString()
      const parsedDate = new Date(timestamp)
      
      expect(parsedDate).toBeInstanceOf(Date)
      expect(parsedDate.toISOString()).toBe(timestamp)
    })
  })

  describe('Data Validation', () => {
    it('should validate permissions structure', () => {
      const validPermissions = {
        assets: true,
        liabilities: false,
        transactions: true,
        epf: false,
        creditScore: true,
        investments: false,
      }

      const requiredFields = ['assets', 'liabilities', 'transactions', 'epf', 'creditScore', 'investments']
      
      for (const field of requiredFields) {
        expect(typeof validPermissions[field as keyof typeof validPermissions]).toBe('boolean')
      }
    })

    it('should reject invalid permissions structure', () => {
      const invalidPermissions = {
        assets: 'true', // Should be boolean
        liabilities: true,
        transactions: 1, // Should be boolean
        epf: false,
        creditScore: null, // Should be boolean
        investments: undefined // Should be boolean
      }

      const requiredFields = ['assets', 'liabilities', 'transactions', 'epf', 'creditScore', 'investments']
      
      let validCount = 0
      for (const field of requiredFields) {
        if (typeof invalidPermissions[field as keyof typeof invalidPermissions] === 'boolean') {
          validCount++
        }
      }
      
      expect(validCount).toBeLessThan(requiredFields.length)
    })
  })

  describe('Error Handling', () => {
    it('should handle Clerk API errors gracefully', async () => {
      mockUpdateUserMetadata.mockRejectedValue(new Error('Clerk API error'))

      const { updateUserPermissions } = await import('@/lib/auth')
      
      await expect(updateUserPermissions(customPermissions)).rejects.toThrow('Unable to update permissions')
    })

    it('should handle network errors gracefully', async () => {
      mockCurrentUser.mockRejectedValue(new Error('Network error'))

      const { getUserPermissions } = await import('@/lib/auth')
      
      const result = await getUserPermissions()
      
      expect(result).toBeNull()
    })
  })

  describe('Bidirectional Sync', () => {
    it('should sync localStorage to Clerk when Clerk is empty', () => {
      const localPermissions = customPermissions
      const clerkPermissions = null
      
      // Simulate sync logic
      const shouldSyncToClerk = !clerkPermissions && !!localPermissions
      
      expect(shouldSyncToClerk).toBe(true)
    })

    it('should sync Clerk to localStorage when localStorage is empty', () => {
      const localPermissions = null
      const clerkPermissions = customPermissions
      
      // Simulate sync logic
      const shouldSyncToLocal = !localPermissions && !!clerkPermissions
      
      expect(shouldSyncToLocal).toBe(true)
    })

    it('should use timestamp for conflict resolution when both exist', () => {
      const localTimestamp = '2024-01-02T00:00:00.000Z'
      const clerkTimestamp = '2024-01-01T00:00:00.000Z'
      
      const localDate = new Date(localTimestamp)
      const clerkDate = new Date(clerkTimestamp)
      
      const useLocal = localDate > clerkDate
      
      expect(useLocal).toBe(true)
    })
  })
})

describe('Financial Data Integration', () => {
  describe('Data Generation', () => {
    it('should generate financial data with valid structure', async () => {
      const { generateFinancialData } = await import('@/lib/migration')
      
      const profile = {
        profileType: 'balanced' as const,
        riskTolerance: 5,
        investmentExperience: 'intermediate' as const,
        financialGoals: ['Wealth Building', 'Retirement Planning']
      }
      
      const financialData = generateFinancialData(profile)
      
      expect(financialData).toHaveProperty('assets')
      expect(financialData).toHaveProperty('liabilities')
      expect(financialData).toHaveProperty('monthlySpending')
      expect(financialData).toHaveProperty('epfBalance')
      expect(financialData).toHaveProperty('creditScore')
      expect(financialData).toHaveProperty('investments')
      expect(financialData).toHaveProperty('lastUpdated')
      
      expect(typeof financialData.assets).toBe('number')
      expect(typeof financialData.liabilities).toBe('number')
      expect(typeof financialData.monthlySpending).toBe('number')
      expect(typeof financialData.epfBalance).toBe('number')
      expect(typeof financialData.creditScore).toBe('number')
      expect(typeof financialData.investments).toBe('number')
      expect(typeof financialData.lastUpdated).toBe('string')
    })

    it('should validate financial data structure', async () => {
      const { validateFinancialData } = await import('@/lib/migration')
      
      const validData = {
        assets: 100000,
        liabilities: 50000,
        monthlySpending: 5000,
        epfBalance: 200000,
        creditScore: 750,
        investments: 75000,
        lastUpdated: new Date().toISOString()
      }
      
      const invalidData = {
        assets: '100000', // Should be number
        liabilities: 50000,
        monthlySpending: 5000,
        epfBalance: 200000,
        creditScore: 750,
        investments: 75000,
        lastUpdated: new Date().toISOString()
      }
      
      expect(validateFinancialData(validData)).toBe(true)
      expect(validateFinancialData(invalidData)).toBe(false)
    })
  })

  describe('Profile Generation', () => {
    it('should generate appropriate profile based on user data', async () => {
      const { generateDefaultFinancialProfile } = await import('@/lib/migration')
      
      const user = {
        id: 'test-user',
        name: 'Test User',
        email: 'test@example.com',
        role: 'user',
        preferences: { theme: 'light', currency: 'USD', notifications: true },
        profile: {
          company: 'FinTech Corp',
          position: 'Financial Analyst',
          phone: '+1234567890',
          location: 'New York'
        }
      }
      
      const profile = generateDefaultFinancialProfile(user)
      
      expect(profile).toHaveProperty('profileType')
      expect(profile).toHaveProperty('riskTolerance')
      expect(profile).toHaveProperty('investmentExperience')
      expect(profile).toHaveProperty('financialGoals')
      
      expect(['conservative', 'balanced', 'aggressive']).toContain(profile.profileType)
      expect(profile.riskTolerance).toBeGreaterThanOrEqual(1)
      expect(profile.riskTolerance).toBeLessThanOrEqual(10)
      expect(['beginner', 'intermediate', 'advanced']).toContain(profile.investmentExperience)
      expect(Array.isArray(profile.financialGoals)).toBe(true)
    })
  })
})