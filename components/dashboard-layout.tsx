"use client"

import type React from "react"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { UserButton, SignedIn, SignedOut } from "@clerk/nextjs"
import {
  HomeIcon,
  ChatBubbleLeftRightIcon,
  ShieldCheckIcon,
  DocumentChartBarIcon,
  Cog6ToothIcon,
  Bars3Icon,
  XMarkIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { usePermissions } from "@/hooks/use-permissions"
import { useAuthState } from "@/hooks/use-auth-state"
import { AuthErrorBoundary, useAuthHealthMonitor } from "@/components/auth-error-boundary"
import { useOfflineMode } from "@/components/clerk-service-fallback"

const navigation = [
  { name: "Home", href: "/", icon: HomeIcon },
  { name: "AI Assistant", href: "/assistant", icon: ChatBubbleLeftRightIcon, highlight: true },
  { name: "Data Permissions", href: "/permissions", icon: ShieldCheckIcon },
  { name: "Reports", href: "/reports", icon: DocumentChartBarIcon },
  { name: "Settings", href: "/settings", icon: Cog6ToothIcon },
]

interface DashboardLayoutProps {
  children: React.ReactNode
}

// Loading component for better UX
function DashboardLoading() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
        <div className="space-y-2">
          <h2 className="text-xl font-semibold">Loading your dashboard...</h2>
          <p className="text-sm text-muted-foreground">Syncing your data and preferences</p>
        </div>
      </div>
    </div>
  )
}

// Enhanced error component for authentication failures
function DashboardError({ error, onRetry, retryCount = 0 }: { 
  error: Error; 
  onRetry: () => void;
  retryCount?: number;
}) {
  const maxRetries = 3
  const canRetry = retryCount < maxRetries

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="flex justify-center">
          <ExclamationTriangleIcon className="h-12 w-12 text-destructive" />
        </div>
        
        <div className="space-y-2">
          <h2 className="text-xl font-semibold">Dashboard Error</h2>
          <p className="text-sm text-muted-foreground">
            We encountered an issue loading your dashboard. This might be due to a 
            network problem or temporary service issue.
          </p>
        </div>

        <div className="bg-muted p-3 rounded-lg text-left space-y-2">
          <p className="text-xs font-mono text-muted-foreground">
            {error.message}
          </p>
          {retryCount > 0 && (
            <p className="text-xs text-muted-foreground">
              Retry attempts: {retryCount}/{maxRetries}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <Button 
            onClick={onRetry} 
            className="w-full"
            disabled={!canRetry}
          >
            <ArrowPathIcon className="h-4 w-4 mr-2" />
            {canRetry ? `Try Again (${maxRetries - retryCount} left)` : 'Reload Page'}
          </Button>

          <Button 
            variant="outline" 
            onClick={() => window.location.href = '/sign-in'}
            className="w-full"
          >
            Go to Sign In
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          If this problem persists, please contact support.
        </p>
      </div>
    </div>
  )
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false)
  const pathname = usePathname()
  const { permissions } = usePermissions()
  const { 
    user, 
    isLoading, 
    isAuthenticated, 
    error, 
    refreshUser, 
    migrationStatus,
    retryCount,
    isRetrying,
    retryAuth 
  } = useAuthState()
  const { healthStatus } = useAuthHealthMonitor()
  const { isOffline } = useOfflineMode()

  const enabledPermissions = Object.values(permissions).filter(Boolean).length
  const totalPermissions = Object.keys(permissions).length
  const isAIActive = enabledPermissions > 0
  
  // Show loading state while authentication is loading
  if (isLoading) {
    return <DashboardLoading />
  }

  // Show error state if there's an authentication error
  if (error) {
    return (
      <DashboardError 
        error={error} 
        onRetry={isRetrying ? () => {} : retryAuth} 
        retryCount={retryCount}
      />
    )
  }

  // Show migration status if available
  const showMigrationStatus = migrationStatus && !migrationStatus.migrated

  return (
    <AuthErrorBoundary 
      maxRetries={3}
      onError={(error, errorInfo) => {
        console.error('Dashboard error boundary triggered:', error, errorInfo)
      }}
    >
      <div className="min-h-screen bg-background">
        {/* Service health status banner */}
        {(healthStatus === 'degraded' || healthStatus === 'unavailable' || isOffline) && (
          <div className="bg-red-50 dark:bg-red-900/20 border-b border-red-200 dark:border-red-800">
            <div className="px-4 py-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <ExclamationTriangleIcon className="h-4 w-4 text-red-600 dark:text-red-400" />
                  <span className="text-sm text-red-800 dark:text-red-200">
                    {isOffline 
                      ? 'Offline Mode: Limited functionality available'
                      : healthStatus === 'unavailable' 
                        ? 'Service Unavailable: Authentication service is down'
                        : 'Service Degraded: Some features may be limited'
                    }
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={refreshUser}
                  className="text-red-800 dark:text-red-200 hover:bg-red-100 dark:hover:bg-red-800/30"
                >
                  <ArrowPathIcon className="h-3 w-3 mr-1" />
                  Refresh
                </Button>
              </div>
            </div>
          </div>
        )}

        <SignedIn>
          {/* Migration status banner */}
          {showMigrationStatus && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border-b border-yellow-200 dark:border-yellow-800">
              <div className="px-4 py-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <ExclamationTriangleIcon className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                    <span className="text-sm text-yellow-800 dark:text-yellow-200">
                      Your account data is being migrated. Some features may be limited.
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={refreshUser}
                    className="text-yellow-800 dark:text-yellow-200 hover:bg-yellow-100 dark:hover:bg-yellow-800/30"
                  >
                    <ArrowPathIcon className="h-3 w-3 mr-1" />
                    Refresh
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Mobile sidebar */}
        <div className={cn("fixed inset-0 z-50 lg:hidden", sidebarOpen ? "block" : "hidden")}>
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="fixed left-0 top-0 h-full w-64 bg-sidebar border-r border-sidebar-border">
            <div className="flex h-16 items-center justify-between px-4">
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="sm" className="text-sidebar-foreground hover:bg-sidebar-accent p-1">
                  <Bars3Icon className="h-4 w-4" />
                </Button>
                <h1 className="text-xl font-bold text-sidebar-foreground">FinAI</h1>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <span className="text-white text-sm font-bold">F</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSidebarOpen(false)}
                  className="text-sidebar-foreground hover:bg-sidebar-accent"
                >
                  <XMarkIcon className="h-5 w-5" />
                </Button>
              </div>
            </div>
            <nav className="px-4 py-4">
              <ul className="space-y-2">
                {navigation.map((item) => (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        pathname === item.href
                          ? "bg-sidebar-primary text-sidebar-primary-foreground"
                          : item.highlight
                            ? "text-blue-400 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      )}
                      onClick={() => setSidebarOpen(false)}
                    >
                      <item.icon className="h-5 w-5" />
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        {/* Desktop sidebar */}
        <div
          className={cn(
            "hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:flex-col transition-all duration-300",
            desktopSidebarCollapsed ? "lg:w-16" : "lg:w-64",
          )}
        >
          <div className="flex grow flex-col gap-y-5 overflow-y-auto bg-sidebar border-r border-sidebar-border px-4">
            <div className="flex h-16 shrink-0 items-center justify-between">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDesktopSidebarCollapsed(!desktopSidebarCollapsed)}
                  className="text-sidebar-foreground hover:bg-sidebar-accent p-1"
                >
                  <Bars3Icon className="h-4 w-4" />
                </Button>
                {!desktopSidebarCollapsed && <h1 className="text-xl font-bold text-sidebar-foreground">fin.ai</h1>}
              </div>
            </div>
            <nav className="flex flex-1 flex-col">
              <ul className="flex flex-1 flex-col gap-y-2">
                {navigation.map((item) => (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center rounded-lg text-sm font-medium transition-colors",
                        desktopSidebarCollapsed
                          ? "justify-center px-2 py-2" // Centered icons when collapsed
                          : "gap-3 px-3 py-2", // Normal spacing when expanded
                        pathname === item.href
                          ? "bg-sidebar-primary text-sidebar-primary-foreground"
                          : item.highlight
                            ? "text-blue-400 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      )}
                      title={desktopSidebarCollapsed ? item.name : undefined}
                    >
                      <item.icon className="h-5 w-5 flex-shrink-0" />
                      {!desktopSidebarCollapsed && item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        {/* Main content */}
        <div className={cn("transition-all duration-300", desktopSidebarCollapsed ? "lg:pl-16" : "lg:pl-64")}>
          {/* Top navigation */}
          <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-border bg-background px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8">
            <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setSidebarOpen(true)}>
              <Bars3Icon className="h-5 w-5" />
            </Button>

            <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
              <div className="flex flex-1 items-center">
                <div className="flex items-center gap-2">
                  <div className={cn("h-2 w-2 rounded-full", isAIActive ? "bg-green-500" : "bg-red-500")} />
                  <span className="text-sm text-muted-foreground">
                    AI Access: {isAIActive ? "Active" : "Restricted"} ({enabledPermissions}/{totalPermissions})
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-x-4 lg:gap-x-6">
                {/* User info display */}
                {user && (
                  <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
                    <span>Welcome, {user.name}</span>
                  </div>
                )}
                
                <UserButton 
                  appearance={{
                    elements: {
                      avatarBox: "h-8 w-8",
                      userButtonPopoverCard: "w-56",
                      userButtonPopoverActionButton: "text-sm"
                    }
                  }}
                  userProfileMode="navigation"
                  userProfileUrl="/settings"
                />
              </div>
            </div>
          </div>

          {/* Page content */}
          <main className="py-6">
            <div className="px-4 sm:px-6 lg:px-8">{children}</div>
          </main>
        </div>
      </SignedIn>

      <SignedOut>
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-4">Welcome to FinAI</h1>
            <p className="text-lg text-muted-foreground mb-8">Please sign in to access your financial dashboard</p>
            <div className="space-x-4">
              <Button asChild>
                <Link href="/sign-in">Sign In</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/sign-up">Sign Up</Link>
              </Button>
            </div>
          </div>
        </div>
      </SignedOut>
      </div>
    </AuthErrorBoundary>
  )
}
