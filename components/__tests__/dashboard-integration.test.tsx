import React from 'react'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { DashboardLayout } from '../dashboard-layout'
import { PermissionsProvider } from '@/hooks/use-permissions'

// Import the mocked modules to get access to the mock functions
import { UserButton, SignedIn, SignedOut } from '@clerk/nextjs'
import { useAuthState } from '@/hooks/use-auth-state'
import { usePermissions } from '@/hooks/use-permissions'
import { AuthErrorBoundary, useAuthHealthMonitor } from '@/components/auth-error-boundary'
import { useOfflineMode } from '@/components/clerk-service-fallback'

// Mock Clerk components and hooks
vi.mock('@clerk/nextjs', () => ({
  UserButton: vi.fn(() => <div data-testid="user-button">User Button</div>),
  SignedIn: vi.fn(({ children }) => <div data-testid="signed-in">{children}</div>),
  SignedOut: vi.fn(({ children }) => <div data-testid="signed-out">{children}</div>),
  useUser: vi.fn(),
  useAuth: vi.fn(),
}))

// Mock Next.js navigation
const mockPush = vi.fn()
const mockPathname = vi.fn(() => '/')

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: mockPathname,
}))

// Mock auth hooks
vi.mock('@/hooks/use-auth-state', () => ({
  useAuthState: vi.fn(),
}))

vi.mock('@/hooks/use-permissions', () => ({
  usePermissions: vi.fn(),
  PermissionsProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

// Mock auth error boundary
vi.mock('@/components/auth-error-boundary', () => ({
  AuthErrorBoundary: vi.fn(({ children }) => <div>{children}</div>),
  useAuthHealthMonitor: vi.fn(),
}))

// Mock clerk service fallback
vi.mock('@/components/clerk-service-fallback', () => ({
  useOfflineMode: vi.fn(),
}))

// Mock Link component
vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

// Test data
const mockUser = {
  id: 'test-user-id',
  name: 'John Doe',
  email: 'john@example.com',
  avatar: 'https://example.com/avatar.jpg',
  role: 'user',
  preferences: {
    theme: 'light',
    currency: 'USD',
    notifications: true,
  },
  profile: {
    company: 'Test Company',
    position: 'Developer',
    phone: '+1234567890',
    location: 'Test City',
  },
}

const mockPermissions = {
  assets: true,
  liabilities: true,
  transactions: true,
  epf: false,
  creditScore: false,
  investments: true,
}

describe('DashboardLayout Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    
    // Reset mocks to default authenticated state
    vi.mocked(useAuthState).mockReturnValue({
      user: mockUser,
      isLoading: false,
      isAuthenticated: true,
      error: null,
      migrationStatus: { migrated: true },
      retryCount: 0,
      isRetrying: false,
      refreshUser: vi.fn(),
      updatePreferences: vi.fn(),
      updateProfile: vi.fn(),
      clearError: vi.fn(),
      retryAuth: vi.fn(),
    })

    vi.mocked(usePermissions).mockReturnValue({
      permissions: mockPermissions,
      updatePermissions: vi.fn(),
      isLoading: false,
      syncError: null,
      clearSyncError: vi.fn(),
    })

    vi.mocked(useAuthHealthMonitor).mockReturnValue({
      healthStatus: 'healthy',
    })

    vi.mocked(useOfflineMode).mockReturnValue({
      isOffline: false,
    })

    // Mock console methods to avoid noise in tests
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Authenticated State Rendering', () => {
    it('renders dashboard layout with authenticated user', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div data-testid="dashboard-content">Dashboard Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      // Should render SignedIn content
      expect(screen.getByTestId('signed-in')).toBeInTheDocument()
      expect(screen.getByTestId('dashboard-content')).toBeInTheDocument()
      
      // Should not render SignedOut content
      expect(screen.queryByTestId('signed-out')).not.toBeInTheDocument()
    })

    it('displays user information in the header', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      // Check for user welcome message
      expect(screen.getByText('Welcome, John Doe')).toBeInTheDocument()
      
      // Check for UserButton component
      expect(screen.getByTestId('user-button')).toBeInTheDocument()
    })

    it('shows AI access status based on permissions', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      // Should show AI as active (4 out of 6 permissions enabled)
      expect(screen.getByText('AI Access: Active (4/6)')).toBeInTheDocument()
    })

    it('renders navigation menu with correct active state', () => {
      mockPathname.mockReturnValue('/assistant')
      
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      // Check navigation items are present
      expect(screen.getByText('Home')).toBeInTheDocument()
      expect(screen.getByText('AI Assistant')).toBeInTheDocument()
      expect(screen.getByText('Data Permissions')).toBeInTheDocument()
      expect(screen.getByText('Reports')).toBeInTheDocument()
      expect(screen.getByText('Settings')).toBeInTheDocument()
    })

    it('handles sidebar toggle functionality', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      // Find mobile menu button
      const mobileMenuButtons = screen.getAllByRole('button')
      const mobileMenuButton = mobileMenuButtons.find(button => 
        button.querySelector('svg') && !button.textContent?.includes('Refresh')
      )
      
      expect(mobileMenuButton).toBeInTheDocument()
      
      // Click should not throw error (functionality is handled by state)
      if (mobileMenuButton) {
        fireEvent.click(mobileMenuButton)
      }
    })
  })

  describe('Unauthenticated State Rendering', () => {
    beforeEach(() => {
      vi.mocked(useAuthState).mockReturnValue({
        user: null,
        isLoading: false,
        isAuthenticated: false,
        error: null,
        migrationStatus: null,
        retryCount: 0,
        isRetrying: false,
        refreshUser: vi.fn(),
        updatePreferences: vi.fn(),
        updateProfile: vi.fn(),
        clearError: vi.fn(),
        retryAuth: vi.fn(),
      })

      // Mock SignedOut to render its children
      vi.mocked(SignedOut).mockImplementation(({ children }) => children)
      // Mock SignedIn to not render
      vi.mocked(SignedIn).mockImplementation(() => null)
    })

    it('renders sign-in/sign-up page for unauthenticated users', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div data-testid="dashboard-content">Dashboard Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      // Should show welcome message and auth buttons
      expect(screen.getByText('Welcome to FinAI')).toBeInTheDocument()
      expect(screen.getByText('Please sign in to access your financial dashboard')).toBeInTheDocument()
      expect(screen.getByText('Sign In')).toBeInTheDocument()
      expect(screen.getByText('Sign Up')).toBeInTheDocument()
      
      // Should not show dashboard content
      expect(screen.queryByTestId('dashboard-content')).not.toBeInTheDocument()
    })

    it('provides correct navigation links for authentication', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      const signInLink = screen.getByText('Sign In').closest('a')
      const signUpLink = screen.getByText('Sign Up').closest('a')
      
      expect(signInLink).toHaveAttribute('href', '/sign-in')
      expect(signUpLink).toHaveAttribute('href', '/sign-up')
    })
  })

  describe('Loading State Rendering', () => {
    beforeEach(() => {
      mockUseAuthState.mockReturnValue({
        user: null,
        isLoading: true,
        isAuthenticated: false,
        error: null,
        migrationStatus: null,
        retryCount: 0,
        isRetrying: false,
        refreshUser: vi.fn(),
        updatePreferences: vi.fn(),
        updateProfile: vi.fn(),
        clearError: vi.fn(),
        retryAuth: vi.fn(),
      })
    })

    it('displays loading state while authentication is loading', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div data-testid="dashboard-content">Dashboard Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      expect(screen.getByText('Loading your dashboard...')).toBeInTheDocument()
      expect(screen.getByText('Syncing your data and preferences')).toBeInTheDocument()
      
      // Should show loading spinner
      const spinner = document.querySelector('.animate-spin')
      expect(spinner).toBeInTheDocument()
      
      // Should not show other content
      expect(screen.queryByTestId('dashboard-content')).not.toBeInTheDocument()
    })
  })

  describe('Error State Rendering', () => {
    const mockError = new Error('Authentication failed')
    const mockRetryAuth = vi.fn()

    beforeEach(() => {
      mockUseAuthState.mockReturnValue({
        user: null,
        isLoading: false,
        isAuthenticated: false,
        error: mockError,
        migrationStatus: null,
        retryCount: 1,
        isRetrying: false,
        refreshUser: vi.fn(),
        updatePreferences: vi.fn(),
        updateProfile: vi.fn(),
        clearError: vi.fn(),
        retryAuth: mockRetryAuth,
      })
    })

    it('displays error state when authentication fails', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div data-testid="dashboard-content">Dashboard Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      expect(screen.getByText('Dashboard Error')).toBeInTheDocument()
      expect(screen.getByText('Authentication failed')).toBeInTheDocument()
      expect(screen.getByText(/We encountered an issue loading your dashboard/)).toBeInTheDocument()
    })

    it('shows retry functionality with correct count', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      const retryButton = screen.getByRole('button', { name: /try again/i })
      expect(retryButton).toBeInTheDocument()
      expect(retryButton).toHaveTextContent('Try Again (2 left)')
      
      fireEvent.click(retryButton)
      expect(mockRetryAuth).toHaveBeenCalled()
    })

    it('shows sign-in redirect option in error state', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      const signInButton = screen.getByRole('button', { name: /go to sign in/i })
      expect(signInButton).toBeInTheDocument()
    })
  })

  describe('Clerk Components Integration', () => {
    it('renders UserButton with correct props', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      expect(mockUserButton).toHaveBeenCalledWith(
        expect.objectContaining({
          appearance: expect.objectContaining({
            elements: expect.objectContaining({
              avatarBox: "h-8 w-8",
              userButtonPopoverCard: "w-56",
              userButtonPopoverActionButton: "text-sm"
            })
          }),
          userProfileMode: "navigation",
          userProfileUrl: "/settings"
        }),
        expect.any(Object)
      )
    })

    it('uses SignedIn component for authenticated content', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div data-testid="test-content">Test Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      expect(mockSignedIn).toHaveBeenCalled()
      expect(screen.getByTestId('signed-in')).toBeInTheDocument()
    })

    it('uses SignedOut component for unauthenticated content', () => {
      mockUseAuthState.mockReturnValue({
        user: null,
        isLoading: false,
        isAuthenticated: false,
        error: null,
        migrationStatus: null,
        retryCount: 0,
        isRetrying: false,
        refreshUser: vi.fn(),
        updatePreferences: vi.fn(),
        updateProfile: vi.fn(),
        clearError: vi.fn(),
        retryAuth: vi.fn(),
      })

      mockSignedOut.mockImplementation(({ children }) => children)
      mockSignedIn.mockImplementation(() => null)

      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      expect(mockSignedOut).toHaveBeenCalled()
    })
  })

  describe('User Data Display and Updates', () => {
    it('displays user data correctly in the interface', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      // User name should be displayed
      expect(screen.getByText('Welcome, John Doe')).toBeInTheDocument()
    })

    it('updates AI access status when permissions change', () => {
      const { rerender } = render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      // Initially shows 4/6 permissions
      expect(screen.getByText('AI Access: Active (4/6)')).toBeInTheDocument()

      // Update permissions to have fewer enabled
      mockUsePermissions.mockReturnValue({
        permissions: {
          ...mockPermissions,
          assets: false,
          liabilities: false,
        },
        updatePermissions: vi.fn(),
        isLoading: false,
        syncError: null,
        clearSyncError: vi.fn(),
      })

      rerender(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      // Should now show 2/6 permissions
      expect(screen.getByText('AI Access: Active (2/6)')).toBeInTheDocument()
    })

    it('shows restricted AI access when no permissions are enabled', () => {
      mockUsePermissions.mockReturnValue({
        permissions: {
          assets: false,
          liabilities: false,
          transactions: false,
          epf: false,
          creditScore: false,
          investments: false,
        },
        updatePermissions: vi.fn(),
        isLoading: false,
        syncError: null,
        clearSyncError: vi.fn(),
      })

      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      expect(screen.getByText('AI Access: Restricted (0/6)')).toBeInTheDocument()
    })
  })

  describe('Navigation and Sidebar Functionality', () => {
    it('highlights active navigation item based on current path', () => {
      mockPathname.mockReturnValue('/assistant')
      
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      // The AI Assistant link should have active styling
      const assistantLinks = screen.getAllByText('AI Assistant')
      expect(assistantLinks.length).toBeGreaterThan(0)
    })

    it('provides correct navigation links', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      // Check all navigation links
      const homeLink = screen.getAllByText('Home')[0].closest('a')
      const assistantLink = screen.getAllByText('AI Assistant')[0].closest('a')
      const permissionsLink = screen.getAllByText('Data Permissions')[0].closest('a')
      const reportsLink = screen.getAllByText('Reports')[0].closest('a')
      const settingsLink = screen.getAllByText('Settings')[0].closest('a')

      expect(homeLink).toHaveAttribute('href', '/')
      expect(assistantLink).toHaveAttribute('href', '/assistant')
      expect(permissionsLink).toHaveAttribute('href', '/permissions')
      expect(reportsLink).toHaveAttribute('href', '/reports')
      expect(settingsLink).toHaveAttribute('href', '/settings')
    })

    it('handles desktop sidebar collapse functionality', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      // Find sidebar toggle buttons (there should be multiple for mobile/desktop)
      const toggleButtons = screen.getAllByRole('button').filter(button => 
        button.querySelector('svg') && !button.textContent?.includes('Refresh') && !button.textContent?.includes('Try Again')
      )
      
      expect(toggleButtons.length).toBeGreaterThan(0)
      
      // Click should not throw error
      fireEvent.click(toggleButtons[0])
    })
  })

  describe('Service Health and Status Indicators', () => {
    it('shows service degraded banner when health status is degraded', () => {
      mockUseAuthHealthMonitor.mockReturnValue({
        healthStatus: 'degraded',
      })

      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      expect(screen.getByText(/Service Degraded: Some features may be limited/)).toBeInTheDocument()
    })

    it('shows service unavailable banner when health status is unavailable', () => {
      mockUseAuthHealthMonitor.mockReturnValue({
        healthStatus: 'unavailable',
      })

      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      expect(screen.getByText(/Service Unavailable: Authentication service is down/)).toBeInTheDocument()
    })

    it('shows offline mode banner when offline', () => {
      mockUseOfflineMode.mockReturnValue({
        isOffline: true,
      })

      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      expect(screen.getByText(/Offline Mode: Limited functionality available/)).toBeInTheDocument()
    })

    it('shows migration status banner when user data is not migrated', () => {
      mockUseAuthState.mockReturnValue({
        user: mockUser,
        isLoading: false,
        isAuthenticated: true,
        error: null,
        migrationStatus: { migrated: false },
        retryCount: 0,
        isRetrying: false,
        refreshUser: vi.fn(),
        updatePreferences: vi.fn(),
        updateProfile: vi.fn(),
        clearError: vi.fn(),
        retryAuth: vi.fn(),
      })

      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      expect(screen.getByText(/Your account data is being migrated/)).toBeInTheDocument()
    })

    it('provides refresh functionality in status banners', () => {
      const mockRefreshUser = vi.fn()
      
      mockUseAuthState.mockReturnValue({
        user: mockUser,
        isLoading: false,
        isAuthenticated: true,
        error: null,
        migrationStatus: { migrated: false },
        retryCount: 0,
        isRetrying: false,
        refreshUser: mockRefreshUser,
        updatePreferences: vi.fn(),
        updateProfile: vi.fn(),
        clearError: vi.fn(),
        retryAuth: vi.fn(),
      })

      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      const refreshButton = screen.getByRole('button', { name: /refresh/i })
      fireEvent.click(refreshButton)
      
      expect(mockRefreshUser).toHaveBeenCalled()
    })
  })

  describe('Error Boundary Integration', () => {
    it('wraps content with AuthErrorBoundary', () => {
      render(
        <PermissionsProvider>
          <DashboardLayout>
            <div>Content</div>
          </DashboardLayout>
        </PermissionsProvider>
      )

      expect(mockAuthErrorBoundary).toHaveBeenCalledWith(
        expect.objectContaining({
          maxRetries: 3,
          onError: expect.any(Function),
        }),
        expect.any(Object)
      )
    })
  })
})