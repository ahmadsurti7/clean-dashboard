import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/api-auth';
import { 
  refreshUserFinancialData,
  type UserFinancialProfile 
} from '@/lib/migration';

// Refresh financial data for the authenticated user
async function handleRefreshFinancialData(request: NextRequest) {
  try {
    const userId = (request as any).userId;
    
    // Parse request body for new profile (optional)
    let newProfile: UserFinancialProfile | undefined;
    
    try {
      const body = await request.json();
      if (body.profile) {
        newProfile = body.profile;
      }
    } catch {
      // No body or invalid JSON, use existing profile
    }

    // Refresh financial data
    const financialData = await refreshUserFinancialData(userId, newProfile);
    
    if (!financialData) {
      return NextResponse.json(
        { error: 'Failed to refresh financial data' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: financialData,
      message: 'Financial data refreshed successfully'
    });
  } catch (error) {
    console.error('Error refreshing financial data:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export const POST = withAuth(handleRefreshFinancialData);