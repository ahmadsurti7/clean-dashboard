# API Authentication with Clerk

This document describes the API authentication implementation using Clerk for the financial dashboard application.

## Overview

All API routes in the application are now secured using Clerk authentication. The implementation uses a middleware pattern that wraps API handlers to ensure only authenticated users can access protected endpoints.

## Implementation

### Authentication Middleware

The `withAuth` middleware function is located in `lib/api-auth.ts` and provides:

- Automatic authentication verification using Clerk's `auth()` function
- Consistent error responses for unauthenticated requests
- User ID injection into request objects for authenticated requests

```typescript
import { withAuth, type AuthenticatedRequest } from '@/lib/api-auth'

export const POST = withAuth(async (request: AuthenticatedRequest) => {
  // request.userId is available here for authenticated users
  // Handle the authenticated request
})
```

### Protected Endpoints

All the following API endpoints are now protected and require authentication:

#### Core API Routes
- `POST /api/chat` - AI chat functionality
- `GET /api/data` - Financial data retrieval
- `POST /api/update-permissions` - Permission updates

#### Authentication API Routes
- `GET /api/auth/user` - User profile retrieval
- `POST /api/auth/profile` - User profile updates
- `POST /api/auth/preferences` - User preference updates
- `GET /api/auth/migration-status` - Migration status check

### Error Responses

Unauthenticated requests receive a standardized error response:

```json
{
  "error": "Authentication required"
}
```

HTTP Status: `401 Unauthorized`

Authentication failures (e.g., invalid tokens) receive:

```json
{
  "error": "Authentication failed"
}
```

HTTP Status: `401 Unauthorized`

## Testing

### Automated Testing

The implementation includes comprehensive tests:

- **Unit Tests**: `lib/__tests__/api-auth.test.ts`
  - Tests the `withAuth` middleware functionality
  - Tests helper functions for authentication validation
  - Mocks Clerk authentication for isolated testing

- **Integration Tests**: `app/api/__tests__/api-security.test.ts`
  - Tests all API routes for proper authentication enforcement
  - Verifies authenticated and unauthenticated request handling

### Manual Testing

Two verification scripts are provided:

1. **Structure Verification**: `scripts/verify-api-auth.js`
   ```bash
   node scripts/verify-api-auth.js
   ```
   - Verifies all API routes use the `withAuth` middleware
   - Tests authentication logic with mock scenarios

2. **Live Endpoint Testing**: `scripts/test-api-endpoints.js`
   ```bash
   # Start the development server first
   npm run dev
   
   # Then test the endpoints
   node scripts/test-api-endpoints.js
   ```
   - Tests actual API endpoints without authentication
   - Verifies all endpoints return 401 Unauthorized as expected

### Browser Testing

To test authenticated requests:

1. Start the development server: `npm run dev`
2. Sign in through the application
3. Use browser developer tools to make API requests
4. Verify requests succeed when authenticated

## Security Features

### Authentication Verification
- Uses Clerk's server-side `auth()` function for secure token validation
- No client-side token handling or storage required
- Automatic session management through Clerk

### Error Handling
- Consistent error responses across all endpoints
- Proper HTTP status codes (401 for authentication errors)
- Error logging for debugging and monitoring

### Request Context
- Authenticated requests receive the user ID in the request context
- User ID can be used for user-specific data operations
- No need to parse tokens or validate user identity in handlers

## Usage Examples

### Basic Protected Route
```typescript
import { withAuth, type AuthenticatedRequest } from '@/lib/api-auth'

export const GET = withAuth(async (request: AuthenticatedRequest) => {
  const userId = request.userId // Available for authenticated users
  
  // Fetch user-specific data
  const userData = await getUserData(userId)
  
  return NextResponse.json({ data: userData })
})
```

### Route with Additional Validation
```typescript
import { withAuth, validateAuthentication } from '@/lib/api-auth'

export const POST = withAuth(async (request: AuthenticatedRequest) => {
  const body = await request.json()
  
  // Additional validation can be performed here
  if (!body.requiredField) {
    return NextResponse.json(
      { error: 'Missing required field' },
      { status: 400 }
    )
  }
  
  // Process authenticated request
  return NextResponse.json({ success: true })
})
```

## Migration Notes

### Changes Made
- All API routes now use the `withAuth` middleware
- Function declarations changed from `export async function` to `export const = withAuth(...)`
- Request objects now include `userId` property for authenticated requests

### Backward Compatibility
- API response formats remain unchanged for successful requests
- Only error responses for unauthenticated requests are new
- Client-side code continues to work without changes (authentication handled by Clerk components)

## Troubleshooting

### Common Issues

1. **401 Errors in Development**
   - Ensure Clerk environment variables are set correctly
   - Verify user is signed in through the application
   - Check browser network tab for authentication headers

2. **Server Errors**
   - Check server logs for authentication errors
   - Verify Clerk configuration is correct
   - Ensure middleware.ts is properly configured

3. **Testing Issues**
   - Mock Clerk's `auth()` function in tests
   - Use the provided test utilities for consistent mocking
   - Verify test environment has proper Clerk configuration

### Debug Mode

Enable debug logging by setting environment variable:
```bash
CLERK_DEBUG=true
```

This will provide detailed authentication logs for troubleshooting.