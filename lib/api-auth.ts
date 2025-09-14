// API authentication utilities for Clerk
import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';

export interface AuthenticatedRequest extends NextRequest {
  userId: string;
}

// Authentication middleware for API routes
export async function withAuth<T extends any[]>(
  handler: (request: AuthenticatedRequest, ...args: T) => Promise<NextResponse>
) {
  return async (request: NextRequest, ...args: T): Promise<NextResponse> => {
    try {
      const { userId } = await auth();
      
      if (!userId) {
        return NextResponse.json(
          { error: 'Authentication required' },
          { status: 401 }
        );
      }

      // Add userId to request object
      const authenticatedRequest = request as AuthenticatedRequest;
      authenticatedRequest.userId = userId;

      return await handler(authenticatedRequest, ...args);
    } catch (error) {
      console.error('Authentication error:', error);
      return NextResponse.json(
        { error: 'Authentication failed' },
        { status: 401 }
      );
    }
  };
}

// Helper function to get authenticated user ID from request
export async function getAuthenticatedUserId(): Promise<string | null> {
  try {
    const { userId } = await auth();
    return userId;
  } catch (error) {
    console.error('Failed to get authenticated user ID:', error);
    return null;
  }
}

// Helper function to create unauthorized response
export function createUnauthorizedResponse(message = 'Authentication required') {
  return NextResponse.json(
    { error: message },
    { status: 401 }
  );
}

// Helper function to create forbidden response
export function createForbiddenResponse(message = 'Access denied') {
  return NextResponse.json(
    { error: message },
    { status: 403 }
  );
}

// Helper function to validate request authentication
export async function validateAuthentication(): Promise<{ success: boolean; userId?: string; error?: string }> {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return { success: false, error: 'No authentication token provided' };
    }

    return { success: true, userId };
  } catch (error) {
    console.error('Authentication validation failed:', error);
    return { success: false, error: 'Invalid authentication token' };
  }
}