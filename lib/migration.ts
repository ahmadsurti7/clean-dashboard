// User data migration utilities and financial data generator
import { clerkClient } from '@clerk/nextjs/server';
import { type User as ClerkUser } from '@clerk/nextjs/server';
import type { User, ClerkUserMetadata } from './auth';

// Financial data interfaces
export interface FinancialData {
  assets: number;
  liabilities: number;
  monthlySpending: number;
  epfBalance: number;
  creditScore: number;
  investments: number;
  lastUpdated: string;
}

export interface UserFinancialProfile {
  profileType: 'conservative' | 'balanced' | 'aggressive';
  riskTolerance: number; // 1-10 scale
  investmentExperience: 'beginner' | 'intermediate' | 'advanced';
  financialGoals: string[];
}

// Migration status interface
export interface MigrationStatus {
  migrated: boolean;
  migratedAt?: string;
  financialDataGenerated: boolean;
  financialDataGeneratedAt?: string;
  version: string;
}

// Static user data to migrate (from data/user.json)
const STATIC_USER_DATA: User = {
  id: "user-001",
  name: "John Doe",
  email: "john.doe@example.com",
  avatar: "/placeholder-user.jpg",
  role: "admin",
  preferences: {
    theme: "light",
    currency: "USD",
    notifications: true
  },
  profile: {
    company: "Tech Corp",
    position: "Financial Analyst",
    phone: "+1 (555) 123-4567",
    location: "New York, NY"
  }
};

/**
 * Check if user data has been migrated to Clerk metadata
 */
export async function checkMigrationStatus(userId: string): Promise<MigrationStatus> {
  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    
    const metadata = user.privateMetadata as ClerkUserMetadata & {
      migrationStatus?: MigrationStatus;
      financialData?: FinancialData;
    };

    return metadata.migrationStatus || {
      migrated: false,
      financialDataGenerated: false,
      version: '1.0.0'
    };
  } catch (error) {
    console.error('Failed to check migration status:', error);
    return {
      migrated: false,
      financialDataGenerated: false,
      version: '1.0.0'
    };
  }
}

/**
 * Migrate static user data to Clerk user metadata
 */
export async function migrateUserData(clerkUser: ClerkUser): Promise<boolean> {
  try {
    const client = await clerkClient();
    
    // Check if already migrated
    const currentMetadata = clerkUser.privateMetadata as ClerkUserMetadata & {
      migrationStatus?: MigrationStatus;
    };
    
    if (currentMetadata.migrationStatus?.migrated) {
      console.log('User data already migrated');
      return true;
    }

    // Prepare migration data
    const migrationData = {
      preferences: STATIC_USER_DATA.preferences,
      profile: STATIC_USER_DATA.profile,
      migrationStatus: {
        migrated: true,
        migratedAt: new Date().toISOString(),
        financialDataGenerated: false,
        version: '1.0.0'
      } as MigrationStatus
    };

    // Update user metadata
    await client.users.updateUserMetadata(clerkUser.id, {
      privateMetadata: {
        ...currentMetadata,
        ...migrationData
      },
      publicMetadata: {
        role: STATIC_USER_DATA.role
      }
    });

    console.log('User data migrated successfully for user:', clerkUser.id);
    return true;
  } catch (error) {
    console.error('Failed to migrate user data:', error);
    return false;
  }
}

/**
 * Generate realistic financial data based on user profile
 */
export function generateFinancialData(profile: UserFinancialProfile): FinancialData {
  const { profileType, riskTolerance } = profile;
  
  // Base ranges for different profile types
  const profileRanges = {
    conservative: {
      assets: { min: 200000, max: 800000 },
      liabilities: { min: 50000, max: 300000 },
      monthlySpending: { min: 25000, max: 60000 },
      epfBalance: { min: 500000, max: 2000000 },
      creditScore: { min: 700, max: 850 },
      investments: { min: 100000, max: 500000 }
    },
    balanced: {
      assets: { min: 300000, max: 1200000 },
      liabilities: { min: 80000, max: 500000 },
      monthlySpending: { min: 35000, max: 80000 },
      epfBalance: { min: 800000, max: 3000000 },
      creditScore: { min: 650, max: 800 },
      investments: { min: 200000, max: 800000 }
    },
    aggressive: {
      assets: { min: 500000, max: 2000000 },
      liabilities: { min: 100000, max: 800000 },
      monthlySpending: { min: 50000, max: 120000 },
      epfBalance: { min: 1000000, max: 5000000 },
      creditScore: { min: 600, max: 750 },
      investments: { min: 400000, max: 1500000 }
    }
  };

  const ranges = profileRanges[profileType];
  
  // Generate random values within ranges, adjusted by risk tolerance
  const riskMultiplier = riskTolerance / 10;
  
  const assets = Math.floor(
    ranges.assets.min + (ranges.assets.max - ranges.assets.min) * Math.random()
  );
  
  const liabilities = Math.floor(
    ranges.liabilities.min + (ranges.liabilities.max - ranges.liabilities.min) * Math.random()
  );
  
  const monthlySpending = Math.floor(
    ranges.monthlySpending.min + (ranges.monthlySpending.max - ranges.monthlySpending.min) * Math.random()
  );
  
  const epfBalance = Math.floor(
    ranges.epfBalance.min + (ranges.epfBalance.max - ranges.epfBalance.min) * Math.random()
  );
  
  // Credit score inversely related to risk for aggressive investors
  const creditScoreRange = ranges.creditScore.max - ranges.creditScore.min;
  const creditScore = Math.floor(
    ranges.creditScore.min + creditScoreRange * (profileType === 'aggressive' ? (1 - riskMultiplier * 0.3) : Math.random())
  );
  
  // Investments positively correlated with risk tolerance
  const investmentRange = ranges.investments.max - ranges.investments.min;
  const investments = Math.floor(
    ranges.investments.min + investmentRange * (0.5 + riskMultiplier * 0.5)
  );

  return {
    assets,
    liabilities,
    monthlySpending,
    epfBalance,
    creditScore,
    investments,
    lastUpdated: new Date().toISOString()
  };
}

/**
 * Generate default financial profile based on user data
 */
export function generateDefaultFinancialProfile(user: User): UserFinancialProfile {
  // Determine profile type based on user role and preferences
  let profileType: UserFinancialProfile['profileType'] = 'balanced';
  
  const position = user.profile.position.toLowerCase();
  
  if (position.includes('analyst') || position.includes('financial')) {
    profileType = 'aggressive';
  } else if (position.includes('manager') || position.includes('director')) {
    profileType = 'balanced';
  } else {
    profileType = 'conservative';
  }

  // Generate risk tolerance (1-10)
  const riskTolerance = profileType === 'conservative' ? 
    Math.floor(Math.random() * 4) + 1 : // 1-4
    profileType === 'balanced' ? 
    Math.floor(Math.random() * 4) + 4 : // 4-7
    Math.floor(Math.random() * 4) + 7;  // 7-10

  // Determine investment experience
  let investmentExperience: UserFinancialProfile['investmentExperience'] = 'intermediate';
  if (user.profile.position.toLowerCase().includes('analyst') || 
      user.profile.position.toLowerCase().includes('financial')) {
    investmentExperience = 'advanced';
  } else if (riskTolerance <= 3) {
    investmentExperience = 'beginner';
  }

  // Generate financial goals based on profile
  const goalOptions = {
    conservative: ['Emergency Fund', 'Retirement Planning', 'Home Purchase', 'Education Fund'],
    balanced: ['Wealth Building', 'Retirement Planning', 'Investment Growth', 'Tax Optimization'],
    aggressive: ['High Returns', 'Portfolio Diversification', 'Alternative Investments', 'Wealth Maximization']
  };

  const availableGoals = goalOptions[profileType];
  const numGoals = Math.floor(Math.random() * 3) + 2; // 2-4 goals
  const financialGoals = availableGoals
    .sort(() => 0.5 - Math.random())
    .slice(0, numGoals);

  return {
    profileType,
    riskTolerance,
    investmentExperience,
    financialGoals
  };
}

/**
 * Generate and store financial data for a user
 */
export async function generateAndStoreFinancialData(
  userId: string, 
  profile?: UserFinancialProfile
): Promise<FinancialData | null> {
  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    
    // Transform Clerk user to our User interface for profile generation
    const userData: User = {
      id: user.id,
      name: user.fullName || user.firstName || 'User',
      email: user.primaryEmailAddress?.emailAddress || '',
      avatar: user.imageUrl,
      role: (user.publicMetadata as { role?: string }).role || 'user',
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
    };

    // Use provided profile or generate default
    const financialProfile = profile || generateDefaultFinancialProfile(userData);
    
    // Generate financial data
    const financialData = generateFinancialData(financialProfile);
    
    // Get current metadata
    const currentMetadata = user.privateMetadata as ClerkUserMetadata & {
      migrationStatus?: MigrationStatus;
      financialData?: FinancialData;
      financialProfile?: UserFinancialProfile;
    };

    // Update migration status
    const updatedMigrationStatus: MigrationStatus = {
      ...currentMetadata.migrationStatus,
      financialDataGenerated: true,
      financialDataGeneratedAt: new Date().toISOString(),
      version: '1.0.0'
    } as MigrationStatus;

    // Store financial data in user metadata
    await client.users.updateUserMetadata(userId, {
      privateMetadata: {
        ...currentMetadata,
        financialData,
        financialProfile,
        migrationStatus: updatedMigrationStatus
      }
    });

    console.log('Financial data generated and stored for user:', userId);
    return financialData;
  } catch (error) {
    console.error('Failed to generate and store financial data:', error);
    return null;
  }
}

/**
 * Retrieve financial data for a user
 */
export async function getUserFinancialData(userId: string): Promise<FinancialData | null> {
  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    
    const metadata = user.privateMetadata as ClerkUserMetadata & {
      financialData?: FinancialData;
      migrationStatus?: MigrationStatus;
    };

    // Check if financial data exists
    if (metadata.financialData && metadata.migrationStatus?.financialDataGenerated) {
      return metadata.financialData;
    }

    // Generate financial data if it doesn't exist
    console.log('Financial data not found, generating new data for user:', userId);
    return await generateAndStoreFinancialData(userId);
  } catch (error) {
    console.error('Failed to retrieve financial data:', error);
    return null;
  }
}

/**
 * Refresh financial data for a user (generate new random data)
 */
export async function refreshUserFinancialData(
  userId: string, 
  newProfile?: UserFinancialProfile
): Promise<FinancialData | null> {
  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    
    const currentMetadata = user.privateMetadata as ClerkUserMetadata & {
      financialProfile?: UserFinancialProfile;
    };

    // Use existing profile if no new profile provided
    const profileToUse = newProfile || currentMetadata.financialProfile;
    
    if (!profileToUse) {
      console.log('No financial profile found, generating default profile');
      return await generateAndStoreFinancialData(userId);
    }

    return await generateAndStoreFinancialData(userId, profileToUse);
  } catch (error) {
    console.error('Failed to refresh financial data:', error);
    return null;
  }
}

/**
 * Complete migration process for a user (migrate user data + generate financial data)
 */
export async function completeMigration(clerkUser: ClerkUser): Promise<{
  userDataMigrated: boolean;
  financialDataGenerated: boolean;
  financialData?: FinancialData;
}> {
  const result = {
    userDataMigrated: false,
    financialDataGenerated: false,
    financialData: undefined as FinancialData | undefined
  };

  try {
    // Step 1: Migrate user data
    result.userDataMigrated = await migrateUserData(clerkUser);
    
    // Step 2: Generate financial data
    const financialData = await generateAndStoreFinancialData(clerkUser.id);
    result.financialDataGenerated = !!financialData;
    result.financialData = financialData || undefined;

    console.log('Migration completed for user:', clerkUser.id, result);
    return result;
  } catch (error) {
    console.error('Failed to complete migration:', error);
    return result;
  }
}

/**
 * Utility to validate financial data structure
 */
export function validateFinancialData(data: any): data is FinancialData {
  return (
    typeof data === 'object' &&
    data !== null &&
    typeof data.assets === 'number' &&
    typeof data.liabilities === 'number' &&
    typeof data.monthlySpending === 'number' &&
    typeof data.epfBalance === 'number' &&
    typeof data.creditScore === 'number' &&
    typeof data.investments === 'number' &&
    typeof data.lastUpdated === 'string'
  );
}

/**
 * Error handling wrapper for migration operations
 */
export async function safeMigrationOperation<T>(
  operation: () => Promise<T>,
  fallback: T,
  operationName: string
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    console.error(`Migration operation '${operationName}' failed:`, error);
    return fallback;
  }
}

// Types are already exported as interfaces above