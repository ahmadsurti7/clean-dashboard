import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/api-auth';
import { 
  generateAndStoreFinancialData, 
  generateDefaultFinancialProfile,
  type UserFinancialProfile 
} from '@/lib/migration';
import { getCurrentUser } from '@/lib/auth';

// Generate new financial data for the authenticated user
async function handleGenerateFinancialData(request: NextRequest) {
  try {
    const userId = (request as any).userId;
    
    // Parse request body for custom profile (optional)
    let customProfile: UserFinancialProfile | undefined;
    
    try {
      const body = await request.json();
      if (body.profile) {
        customProfile = body.profile;
      }
    } catch {
      // No body or invalid JSON, use default profile
    }

    // Get current user data for profile generation if no custom profile
    let profile = customProfile;
    if (!profile) {
      const user = await getCurrentUser();
      if (user) {
        profile = generateDefaultFinancialProfile(user);
      }
    }

    // Generate and store financial data
    const financialData = await generateAndStoreFinancialData(userId, profile);
    
    if (!financialData) {
      return NextResponse.json(
        { error: 'Failed to generate financial data' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: financialData,
      profile: profile,
      message: 'Financial data generated successfully'
    });
  } catch (error) {
    console.error('Error generating financial data:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export const POST = withAuth(handleGenerateFinancialData);