import { describe, it, expect, vi, beforeEach } from 'vitest'
import { 
  isAuthenticated, 
  getCurrentUser, 
  getUser, 
  updateUserPreferences, 
  updateUserProfile,
  getUserFinancialDataAuth,
  getUserPermissions,
  updateUserPermissions,
  checkUserMigrationStatus,
  getToken,
  type User 
} from '../auth'

// Mock Clerk modules
vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn(),
  currentUser: vi.fn(),
  clerkClient: vi.fn()
}))

vi.mock('../migration', () => ({
  checkMigrationStatus: vi.fn(),
  completeMigration: vi.fn(),
  getUserFinancialData: vi.fn()
}))

const mockAuth = vi.mocked(await import('@clerk/nextjs/server')).auth
const mockCurrentUser = vi.mocked(await import('@clerk/nextjs/server')).currentUser
const mockClerkClient = vi.mocked(await import('@clerk/nextjs/server')).clerkClient
const mockMigration = vi.mocked(await import('../migration'))

// Mock Clerk user object
const createMockClerkUser = (overrides = {}) => ({
  id: 'user-123',
  fullName: 'John Doe',
  firstName: 'John',
  primaryEmailAddress: { emailAddress: 'john@example.com' },
  imageUrl: 'https://example.com/avatar.jpg',
  privateMetadata: {
    migrated: true,
    preferences: {
      theme: 'light',
      currency: 'USD',
      notifications: true
    },
    profile: {
      company: 'Test Corp',
      position: 'Developer',
      phone: '+1234567890',
      location: 'Test City'
    }
  },
  publicMetadata: {
    role: 'user'
  },
  ...overrides
})

describe('Authentication Service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('isAuthenticated', () => {
    it('should return true when user is authenticated', async () => {
      mockAuth.mockResolvedValue({ userId: 'user-123' })

      const result = await isAuthenticated()

      expect(result).toBe(true)
    })

    it('should return false when user is not authenticated', async () => {
      mockAuth.mockResolvedValue({ userId: null })

      const result = await isAuthenticated()

      expect(result).toBe(false)
    })

    it('should return false when auth throws error', async () => {
      mockAuth.mockRejectedValue(new Error('Auth error'))

      const result = await isAuthenticated()

      expect(result).toBe(false)
    })
  })

  describe('getCurrentUser', () => {
    it('should return transformed user when authenticated and migrated', async () => {
      const mockClerkUser = createMockClerkUser()
      mockCurrentUser.mockResolvedValue(mockClerkUser)

      const result = await getCurrentUser()

      expect(result).toEqual({
        id: 'user-123',
        name: 'John Doe',
        email: 'john@example.com',
        avatar: 'https://example.com/avatar.jpg',
        role: 'user',
        preferences: {
          theme: 'light',
          currency: 'USD',
          notifications: true
        },
        profile: {
          company: 'Test Corp',
          position: 'Developer',
          phone: '+1234567890',
          location: 'Test City'
        }
      })
    })

    it('should return null when not authenticated', async () => {
      mockCurrentUser.mockResolvedValue(null)

      const result = await getCurrentUser()

      expect(result).toBeNull()
    })

    it('should handle user without migration', async () => {
      const mockClerkUser = createMockClerkUser({
        privateMetadata: { migrated: false }
      })
      mockCurrentUser
        .mockResolvedValueOnce(mockClerkUser)
        .mockResolvedValueOnce(createMockClerkUser()) // After migration

      mockMigration.checkMigrationStatus.mockResolvedValue({
        migrated: false,
        migratedAt: null
      })
      mockMigration.completeMigration.mockResolvedValue({
        userDataMigrated: true,
        financialDataGenerated: true
      })

      const result = await getCurrentUser()

      expect(mockMigration.completeMigration).toHaveBeenCalledWith(mockClerkUser)
      expect(result).toBeTruthy()
    })

    it('should throw error when getCurrentUser fails', async () => {
      mockCurrentUser.mockRejectedValue(new Error('Clerk error'))

      await expect(getCurrentUser()).rejects.toThrow('Unable to retrieve user information')
    })
  })

  describe('getUser', () => {
    it('should return user when authenticated', async () => {
      mockAuth.mockResolvedValue({ userId: 'user-123' })
      const mockClerkUser = createMockClerkUser()
      mockCurrentUser.mockResolvedValue(mockClerkUser)

      const result = await getUser()

      expect(result).toBeTruthy()
      expect(result.id).toBe('user-123')
    })

    it('should throw error when not authenticated', async () => {
      mockAuth.mockResolvedValue({ userId: null })

      await expect(getUser()).rejects.toThrow('User not authenticated')
    })

    it('should throw error when user not found', async () => {
      mockAuth.mockResolvedValue({ userId: 'user-123' })
      mockCurrentUser.mockResolvedValue(null)

      await expect(getUser()).rejects.toThrow('User not found')
    })
  })

  describe('updateUserPreferences', () => {
    it('should update user preferences successfully', async () => {
      const mockClerkUser = createMockClerkUser()
      mockCurrentUser.mockResolvedValue(mockClerkUser)
      
      const mockClient = {
        users: {
          updateUserMetadata: vi.fn().mockResolvedValue({})
        }
      }
      mockClerkClient.mockResolvedValue(mockClient)

      const newPreferences = { theme: 'dark' }
      await updateUserPreferences(newPreferences)

      expect(mockClient.users.updateUserMetadata).toHaveBeenCalledWith(
        'user-123',
        {
          privateMetadata: {
            ...mockClerkUser.privateMetadata,
            preferences: {
              theme: 'dark',
              currency: 'USD',
              notifications: true
            }
          }
        }
      )
    })

    it('should throw error when not authenticated', async () => {
      mockCurrentUser.mockResolvedValue(null)

      await expect(updateUserPreferences({ theme: 'dark' }))
        .rejects.toThrow('Unable to update preferences')
    })
  })

  describe('updateUserProfile', () => {
    it('should update user profile successfully', async () => {
      const mockClerkUser = createMockClerkUser()
      mockCurrentUser.mockResolvedValue(mockClerkUser)
      
      const mockClient = {
        users: {
          updateUserMetadata: vi.fn().mockResolvedValue({})
        }
      }
      mockClerkClient.mockResolvedValue(mockClient)

      const newProfile = { company: 'New Corp' }
      await updateUserProfile(newProfile)

      expect(mockClient.users.updateUserMetadata).toHaveBeenCalledWith(
        'user-123',
        {
          privateMetadata: {
            ...mockClerkUser.privateMetadata,
            profile: {
              company: 'New Corp',
              position: 'Developer',
              phone: '+1234567890',
              location: 'Test City'
            }
          }
        }
      )
    })

    it('should throw error when not authenticated', async () => {
      mockCurrentUser.mockResolvedValue(null)

      await expect(updateUserProfile({ company: 'New Corp' }))
        .rejects.toThrow('Unable to update profile')
    })
  })

  describe('getUserFinancialDataAuth', () => {
    it('should return financial data for authenticated user', async () => {
      const mockClerkUser = createMockClerkUser()
      mockCurrentUser.mockResolvedValue(mockClerkUser)
      
      const mockFinancialData = { assets: 1000, liabilities: 500 }
      mockMigration.getUserFinancialData.mockResolvedValue(mockFinancialData)

      const result = await getUserFinancialDataAuth()

      expect(mockMigration.getUserFinancialData).toHaveBeenCalledWith('user-123')
      expect(result).toEqual(mockFinancialData)
    })

    it('should return null when not authenticated', async () => {
      mockCurrentUser.mockResolvedValue(null)

      const result = await getUserFinancialDataAuth()

      expect(result).toBeNull()
    })

    it('should return null on error', async () => {
      mockCurrentUser.mockRejectedValue(new Error('Auth error'))

      const result = await getUserFinancialDataAuth()

      expect(result).toBeNull()
    })
  })

  describe('getUserPermissions', () => {
    it('should return user permissions', async () => {
      const mockClerkUser = createMockClerkUser({
        privateMetadata: {
          ...createMockClerkUser().privateMetadata,
          permissions: { read: true, write: false },
          permissionsLastUpdated: '2024-01-01T00:00:00Z'
        }
      })
      mockCurrentUser.mockResolvedValue(mockClerkUser)

      const result = await getUserPermissions()

      expect(result).toEqual({
        permissions: { read: true, write: false },
        lastUpdated: '2024-01-01T00:00:00Z'
      })
    })

    it('should return null permissions for new user', async () => {
      const mockClerkUser = createMockClerkUser()
      mockCurrentUser.mockResolvedValue(mockClerkUser)

      const result = await getUserPermissions()

      expect(result).toEqual({
        permissions: null,
        lastUpdated: null
      })
    })

    it('should return null when not authenticated', async () => {
      mockCurrentUser.mockResolvedValue(null)

      const result = await getUserPermissions()

      expect(result).toBeNull()
    })
  })

  describe('updateUserPermissions', () => {
    it('should update user permissions successfully', async () => {
      const mockClerkUser = createMockClerkUser()
      mockCurrentUser.mockResolvedValue(mockClerkUser)
      
      const mockClient = {
        users: {
          updateUserMetadata: vi.fn().mockResolvedValue({})
        }
      }
      mockClerkClient.mockResolvedValue(mockClient)

      const newPermissions = { read: true, write: true }
      await updateUserPermissions(newPermissions)

      expect(mockClient.users.updateUserMetadata).toHaveBeenCalledWith(
        'user-123',
        expect.objectContaining({
          privateMetadata: expect.objectContaining({
            permissions: newPermissions,
            permissionsVersion: '1.0.0'
          })
        })
      )
    })

    it('should throw error when not authenticated', async () => {
      mockCurrentUser.mockResolvedValue(null)

      await expect(updateUserPermissions({ read: true }))
        .rejects.toThrow('Unable to update permissions')
    })
  })

  describe('checkUserMigrationStatus', () => {
    it('should return migration status for authenticated user', async () => {
      const mockClerkUser = createMockClerkUser()
      mockCurrentUser.mockResolvedValue(mockClerkUser)
      
      const mockStatus = { migrated: true, migratedAt: '2024-01-01T00:00:00Z' }
      mockMigration.checkMigrationStatus.mockResolvedValue(mockStatus)

      const result = await checkUserMigrationStatus()

      expect(mockMigration.checkMigrationStatus).toHaveBeenCalledWith('user-123')
      expect(result).toEqual(mockStatus)
    })

    it('should return null when not authenticated', async () => {
      mockCurrentUser.mockResolvedValue(null)

      const result = await checkUserMigrationStatus()

      expect(result).toBeNull()
    })

    it('should return null on error', async () => {
      mockCurrentUser.mockRejectedValue(new Error('Auth error'))

      const result = await checkUserMigrationStatus()

      expect(result).toBeNull()
    })
  })

  describe('getToken', () => {
    it('should return token when authenticated', async () => {
      const mockGetToken = vi.fn().mockResolvedValue('mock-token')
      mockAuth.mockResolvedValue({ getToken: mockGetToken })

      const result = await getToken()

      expect(result).toBe('mock-token')
    })

    it('should return null on error', async () => {
      mockAuth.mockRejectedValue(new Error('Auth error'))

      const result = await getToken()

      expect(result).toBeNull()
    })
  })

  describe('User transformation', () => {
    it('should handle user with minimal data', async () => {
      const mockClerkUser = {
        id: 'user-456',
        fullName: null,
        firstName: 'Jane',
        primaryEmailAddress: { emailAddress: 'jane@example.com' },
        imageUrl: null,
        privateMetadata: { migrated: true },
        publicMetadata: {}
      }
      mockCurrentUser.mockResolvedValue(mockClerkUser)

      const result = await getCurrentUser()

      expect(result).toEqual({
        id: 'user-456',
        name: 'Jane',
        email: 'jane@example.com',
        avatar: null,
        role: 'user',
        preferences: {
          theme: 'light',
          currency: 'USD',
          notifications: true
        },
        profile: {
          company: '',
          position: '',
          phone: '',
          location: ''
        }
      })
    })

    it('should handle user with no name', async () => {
      const mockClerkUser = {
        id: 'user-789',
        fullName: null,
        firstName: null,
        primaryEmailAddress: { emailAddress: 'user@example.com' },
        imageUrl: null,
        privateMetadata: { migrated: true },
        publicMetadata: {}
      }
      mockCurrentUser.mockResolvedValue(mockClerkUser)

      const result = await getCurrentUser()

      expect(result?.name).toBe('User')
    })
  })
})