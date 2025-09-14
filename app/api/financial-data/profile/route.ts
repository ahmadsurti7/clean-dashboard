import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/api-auth';
import { clerkClient } from '@clerk/nextjs/server';
import { 
  generateDefaultFinancialProfile,
  type UserFinancialProfile 
} from '@/lib/migration';
import { getCurrentUser, type ClerkUserMetadata } from '@/lib/auth';

// Get user's financial profile
async function handleGetFinancialProfile(request: NextRequest) {
  try {
    const userId = (request as any).userId;
    
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    
    const metadata = user.privateMetadata as ClerkUserMetadata & {
      financialProfile?: UserFinancialProfile;
    };

    let profile = metadata.financialProfile;
    
    // Generate default profile if none exists
    if (!profile) {
      const currentUser = await getCurrentUser();
      if (currentUser) {
        profile = generateDefaultFinancialProfile(currentUser);
      }
    }

    return NextResponse.json({
      success: true,
      profile: profile || null
    });
  } catch (error) {
    console.error('Error getting financial profile:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Update user's financial profile
async function handleUpdateFinancialProfile(request: NextRequest) {
  try {
    const userId = (request as any).userId;
    const body = await request.json();
    
    if (!body.profile) {
      return NextResponse.json(
        { error: 'Profile data is required' },
        { status: 400 }
      );
    }

    const newProfile: UserFinancialProfile = body.profile;
    
    // Validate profile structure
    const requiredFields = ['profileType', 'riskTolerance', 'investmentExperience', 'financialGoals'];
    for (const field of requiredFields) {
      if (!(field in newProfile)) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 }
        );
      }
    }

    // Validate profile values
    if (!['conservative', 'balanced', 'aggressive'].includes(newProfile.profileType)) {
      return NextResponse.json(
        { error: 'Invalid profile type' },
        { status: 400 }
      );
    }

    if (newProfile.riskTolerance < 1 || newProfile.riskTolerance > 10) {
      return NextResponse.json(
        { error: 'Risk tolerance must be between 1 and 10' },
        { status: 400 }
      );
    }

    if (!['beginner', 'intermediate', 'advanced'].includes(newProfile.investmentExperience)) {
      return NextResponse.json(
        { error: 'Invalid investment experience level' },
        { status: 400 }
      );
    }

    // Update user metadata
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const currentMetadata = user.privateMetadata as ClerkUserMetadata;

    await client.users.updateUserMetadata(userId, {
      privateMetadata: {
        ...currentMetadata,
        financialProfile: newProfile
      }
    });

    return NextResponse.json({
      success: true,
      profile: newProfile,
      message: 'Financial profile updated successfully'
    });
  } catch (error) {
    console.error('Error updating financial profile:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGetFinancialProfile);
export const PUT = withAuth(handleUpdateFinancialProfile);