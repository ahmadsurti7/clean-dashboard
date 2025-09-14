# Design Document

## Overview

This design outlines the integration of Clerk authentication into the existing Next.js App Router application. The implementation will replace the current simplified authentication system (`lib/auth.ts`) with Clerk's robust authentication solution while preserving the existing user experience and data structure.

The design follows Clerk's latest App Router guidelines, using `clerkMiddleware()` for route protection and `<ClerkProvider>` for React context management. The existing dashboard layout, permissions system, and user data structure will be maintained with minimal disruption.

## Architecture

### Authentication Flow
```
User Request → Middleware (clerkMiddleware) → Route Protection → Component Rendering
                    ↓
              Clerk Authentication Check
                    ↓
          Authenticated: Continue to App
          Unauthenticated: Redirect to Sign-in
```

### Component Hierarchy
```
app/layout.tsx (ClerkProvider)
├── DashboardLayout (Updated with Clerk components)
│   ├── Navigation (Protected routes)
│   ├── UserButton (Clerk component)
│   └── Page Content
└── Sign-in/Sign-up Pages (Clerk hosted)
```

### Data Migration Strategy
```
Static user.json → Clerk User Metadata
├── Profile data (name, email, avatar)
├── Preferences (theme, currency, notifications)
├── Company info (company, position, phone, location)
└── Permissions (stored in localStorage + Clerk metadata)
```

## Components and Interfaces

### 1. Middleware Configuration
**File:** `middleware.ts`
- Implements `clerkMiddleware()` from `@clerk/nextjs/server`
- Protects all routes except public assets and API routes
- Handles automatic redirects for unauthenticated users

### 2. Layout Provider Integration
**File:** `app/layout.tsx`
- Wraps application with `<ClerkProvider>`
- Maintains existing `PermissionsProvider` and other providers
- Preserves current styling and metadata

### 3. Authentication Service Refactor
**File:** `lib/auth.ts`
- Replace static user functions with Clerk-based implementations
- Integrate with `auth()` and `currentUser()` from `@clerk/nextjs/server`
- Maintain existing interface for backward compatibility
- Add user metadata management for preferences and profile data

### 4. Dashboard Layout Updates
**File:** `components/dashboard-layout.tsx`
- Replace custom user dropdown with Clerk's `<UserButton>`
- Update user data fetching to use Clerk's user object
- Integrate `<SignedIn>` and `<SignedOut>` components for conditional rendering
- Maintain existing navigation and sidebar functionality

### 5. User Data Management
**New Interface:**
```typescript
interface ClerkUserMetadata {
  preferences: {
    theme: string;
    currency: string;
    notifications: boolean;
  };
  profile: {
    company: string;
    position: string;
    phone: string;
    location: string;
  };
  permissions?: Permissions;
}
```

## Data Models

### User Data Structure
The existing user data structure will be preserved and mapped to Clerk's user object:

```typescript
// Current structure (maintained)
interface User {
  id: string;           // → clerk.user.id
  name: string;         // → clerk.user.fullName
  email: string;        // → clerk.user.primaryEmailAddress.emailAddress
  avatar?: string;      // → clerk.user.imageUrl
  role: string;         // → clerk.user.publicMetadata.role
  preferences: {...};   // → clerk.user.privateMetadata.preferences
  profile: {...};       // → clerk.user.privateMetadata.profile
}
```

### Metadata Storage Strategy
- **Public Metadata:** Role information (visible to other users if needed)
- **Private Metadata:** User preferences, profile data, permissions
- **Unsafe Metadata:** Temporary data, cache (not used in this implementation)

### Migration Data Mapping
```typescript
// Migration function to move static data to Clerk
const migrateUserData = async (clerkUser: User) => {
  const staticData = userData; // from data/user.json
  
  await clerkUser.update({
    privateMetadata: {
      preferences: staticData.preferences,
      profile: staticData.profile,
      migrated: true,
      migratedAt: new Date().toISOString()
    },
    publicMetadata: {
      role: staticData.role
    }
  });
};
```

## Error Handling

### Authentication Errors
1. **Missing Environment Variables**
   - Check for required Clerk keys on app startup
   - Display clear error messages in development
   - Prevent app startup in production if keys are missing

2. **Session Expiration**
   - Automatic redirect to sign-in page
   - Preserve intended destination for post-login redirect
   - Clear any cached user data

3. **API Authentication Failures**
   - Return 401 status for unauthenticated API requests
   - Implement retry logic with token refresh
   - Log authentication failures for monitoring

### Data Migration Errors
1. **Metadata Update Failures**
   - Fallback to default values if migration fails
   - Log migration errors for debugging
   - Allow users to manually update preferences

2. **Permission Sync Issues**
   - Maintain localStorage as backup for permissions
   - Sync permissions to Clerk metadata when possible
   - Handle conflicts between local and remote permissions

### Network and Service Errors
1. **Clerk Service Unavailable**
   - Implement graceful degradation
   - Show appropriate error messages
   - Provide offline functionality where possible

## Testing Strategy

### Unit Tests
1. **Authentication Service Tests**
   - Mock Clerk functions for isolated testing
   - Test user data transformation functions
   - Verify error handling scenarios

2. **Component Integration Tests**
   - Test dashboard layout with authenticated/unauthenticated states
   - Verify proper rendering of Clerk components
   - Test user data display and updates

### Integration Tests
1. **Authentication Flow Tests**
   - Test complete sign-in/sign-up flows
   - Verify middleware route protection
   - Test session management and expiration

2. **Data Migration Tests**
   - Test migration from static data to Clerk metadata
   - Verify data integrity after migration
   - Test fallback scenarios

### End-to-End Tests
1. **User Journey Tests**
   - Complete authentication flows
   - Dashboard navigation with authentication
   - User profile management
   - Sign-out and session cleanup

2. **Permission System Tests**
   - Test permission updates with Clerk integration
   - Verify AI access control based on permissions
   - Test permission persistence across sessions

### Environment Configuration Tests
1. **Development Environment**
   - Test with Clerk development keys
   - Verify error handling for missing configuration
   - Test hot reloading with authentication

2. **Production Readiness**
   - Verify production environment variable setup
   - Test with production Clerk instance
   - Validate security headers and HTTPS requirements

## Implementation Phases

### Phase 1: Core Authentication Setup
- Install Clerk SDK and configure environment variables
- Create middleware.ts with clerkMiddleware
- Update app/layout.tsx with ClerkProvider
- Basic sign-in/sign-up functionality

### Phase 2: User Data Integration
- Refactor lib/auth.ts to use Clerk APIs
- Implement user metadata management
- Create data migration utilities
- Update dashboard layout with Clerk components

### Phase 3: Route Protection and API Security
- Implement comprehensive route protection
- Secure API routes with Clerk authentication
- Add error handling and fallback mechanisms
- Test authentication flows

### Phase 4: Data Migration and Cleanup
- Migrate existing user data to Clerk metadata
- Update permissions system integration
- Remove deprecated authentication code
- Comprehensive testing and validation