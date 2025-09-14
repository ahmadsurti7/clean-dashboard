import { renderHook, act } from '@testing-library/react'
import { useAuthState } from '@/hooks/use-auth-state'

// Mock Clerk hooks
jest.mock('@clerk/nextjs', () => ({
  useUser: () => ({
    user: {
      id: 'test-user-id',
      fullName: 'Test User',
      firstName: 'Test',
      primaryEmailAddress: { emailAddress: 'test@example.com' },
      imageUrl: 'https://example.com/avatar.jpg',
    },
    isLoaded: true,
  }),
  useAuth: () => ({
    isSignedIn: true,
  }),
}))

// Mock auth error handler
jest.mock('@/components/auth-error-boundary', () => ({
  useAuthErrorHandler: () => ({
    handleAuthError: jest.fn(),
  }),
}))

// Mock fetch
global.fetch = jest.fn()

describe('useAuthState', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 404,
    })
  })

  it('should initialize with loading state', () => {
    const { result } = renderHook(() => useAuthState())
    
    expect(result.current.isLoading).toBe(true)
    expect(result.current.user).toBe(null)
    expect(result.current.isAuthenticated).toBe(false)
  })

  it('should create user from Clerk data when API fails', async () => {
    const { result, waitForNextUpdate } = renderHook(() => useAuthState())
    
    await act(async () => {
      await waitForNextUpdate()
    })
    
    expect(result.current.isLoading).toBe(false)
    expect(result.current.user).toEqual({
      id: 'test-user-id',
      name: 'Test User',
      email: 'test@example.com',
      avatar: 'https://example.com/avatar.jpg',
      role: 'user',
      preferences: {
        theme: 'light',
        currency: 'USD',
        notifications: true,
      },
      profile: {
        company: '',
        position: '',
        phone: '',
        location: '',
      },
    })
    expect(result.current.isAuthenticated).toBe(true)
  })

  it('should handle preference updates with optimistic updates', async () => {
    const { result, waitForNextUpdate } = renderHook(() => useAuthState())
    
    await act(async () => {
      await waitForNextUpdate()
    })
    
    const newPreferences = { theme: 'dark' }
    
    await act(async () => {
      await result.current.updatePreferences(newPreferences)
    })
    
    expect(result.current.user?.preferences.theme).toBe('dark')
  })
})