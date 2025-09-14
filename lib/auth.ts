// Clerk-based authentication service
import { auth, currentUser, clerkClient } from '@clerk/nextjs/server';
import { type User as ClerkUser } from '@clerk/nextjs/server';

// Import user data with proper typing
const userData = {
  "id": "user-001",
  "name": "John Doe",
  "email": "john.doe@example.com",
  "avatar": "/placeholder-user.jpg",
  "role": "admin",
  "preferences": {
    "theme": "light",
    "currency": "USD",
    "notifications": true
  },
  "profile": {
    "company": "Tech Corp",
    "position": "Financial Analyst",
    "phone": "+1 (555) 123-4567",
    "location": "New York, NY"
  }
};

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: string;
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
}

export interface ClerkUserMetadata {
  preferences?: {
    theme: string;
    currency: string;
    notifications: boolean;
  };
  profile?: {
    company: string;
    position: string;
    phone: string;
    location: string;
  };
  migrated?: boolean;
  migratedAt?: string;
  // New migration fields
  migrationStatus?: MigrationStatus;
  financialData?: any; // Will be typed as FinancialData from migration module
  financialProfile?: any; // Will be typed as UserFinancialProfile from migration module
}

// Default user data for fallback scenarios
const getDefaultUserData = (): Omit<User, 'id' | 'name' | 'email' | 'avatar'> => ({
  role: 'user',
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
});

// Transform Clerk user to our User interface
const transformClerkUser = (clerkUser: ClerkUser): User => {
  const metadata = clerkUser.privateMetadata as ClerkUserMetadata;
  const publicMetadata = clerkUser.publicMetadata as { role?: string };
  const defaultData = getDefaultUserData();

  return {
    id: clerkUser.id,
    name: clerkUser.fullName || clerkUser.firstName || 'User',
    email: clerkUser.primaryEmailAddress?.emailAddress || '',
    avatar: clerkUser.imageUrl,
    role: publicMetadata.role || defaultData.role,
    preferences: metadata.preferences || defaultData.preferences,
    profile: metadata.profile || defaultData.profile
  };
};

// Check if user is authenticated
export const isAuthenticated = async (): Promise<boolean> => {
  try {
    const { userId } = await auth();
    return !!userId;
  } catch (error) {
    console.error('Authentication check failed:', error);
    return false;
  }
};

// Get current authenticated user
export const getCurrentUser = async (): Promise<User | null> => {
  try {
    const clerkUser = await currentUser();
    
    if (!clerkUser) {
      return null;
    }

    // Check if user data needs migration
    const metadata = clerkUser.privateMetadata as ClerkUserMetadata;
    if (!metadata.migrated) {
      await migrateUserData(clerkUser);
      // Refetch user after migration
      const updatedUser = await currentUser();
      return updatedUser ? transformClerkUser(updatedUser) : null;
    }

    return transformClerkUser(clerkUser);
  } catch (error) {
    console.error('Failed to get current user:', error);
    throw new Error('Unable to retrieve user information');
  }
};

// Synchronous version for compatibility (throws if not authenticated)
export const getUser = async (): Promise<User> => {
  const { userId } = await auth();
  
  if (!userId) {
    throw new Error('User not authenticated');
  }

  // For compatibility, return the current user
  const user = await getCurrentUser();
  if (!user) {
    throw new Error('User not found');
  }
  
  return user;
};

// Import migration utilities
import { 
  checkMigrationStatus, 
  completeMigration, 
  getUserFinancialData,
  type MigrationStatus 
} from './migration';

// Migrate static user data to Clerk metadata (now uses migration utilities)
const migrateUserData = async (clerkUser: ClerkUser): Promise<void> => {
  try {
    // Check if migration is needed
    const migrationStatus = await checkMigrationStatus(clerkUser.id);
    
    if (migrationStatus.migrated) {
      console.log('User data already migrated');
      return;
    }

    // Perform complete migration (user data + financial data)
    const result = await completeMigration(clerkUser);
    
    if (result.userDataMigrated) {
      console.log('User data migrated successfully');
    } else {
      console.warn('User data migration failed, using defaults');
    }

    if (result.financialDataGenerated) {
      console.log('Financial data generated successfully');
    } else {
      console.warn('Financial data generation failed');
    }
  } catch (error) {
    console.error('Failed to migrate user data:', error);
    // Don't throw here - allow user to continue with default data
  }
};

// Update user preferences in Clerk metadata
export const updateUserPreferences = async (preferences: Partial<User['preferences']>): Promise<void> => {
  try {
    const clerkUser = await currentUser();
    
    if (!clerkUser) {
      throw new Error('User not authenticated');
    }

    const currentMetadata = clerkUser.privateMetadata as ClerkUserMetadata;
    const updatedPreferences = {
      ...currentMetadata.preferences,
      ...preferences
    };

    const client = await clerkClient();
    await client.users.updateUserMetadata(clerkUser.id, {
      privateMetadata: {
        ...currentMetadata,
        preferences: updatedPreferences
      }
    });
  } catch (error) {
    console.error('Failed to update user preferences:', error);
    throw new Error('Unable to update preferences');
  }
};

// Update user profile in Clerk metadata
export const updateUserProfile = async (profile: Partial<User['profile']>): Promise<void> => {
  try {
    const clerkUser = await currentUser();
    
    if (!clerkUser) {
      throw new Error('User not authenticated');
    }

    const currentMetadata = clerkUser.privateMetadata as ClerkUserMetadata;
    const updatedProfile = {
      ...currentMetadata.profile,
      ...profile
    };

    const client = await clerkClient();
    await client.users.updateUserMetadata(clerkUser.id, {
      privateMetadata: {
        ...currentMetadata,
        profile: updatedProfile
      }
    });
  } catch (error) {
    console.error('Failed to update user profile:', error);
    throw new Error('Unable to update profile');
  }
};

// API call with Clerk authentication
export const apiCall = async (endpoint: string, options: RequestInit = {}) => {
  try {
    const { getToken } = await auth();
    const token = await getToken();

    const headers = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    };

    const response = await fetch(endpoint, {
      ...options,
      headers,
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Authentication required');
      }
      throw new Error(`API call failed: ${response.statusText}`);
    }

    return response;
  } catch (error) {
    console.error('API call failed:', error);
    throw error;
  }
};

// Financial data access functions
export const getUserFinancialDataAuth = async (): Promise<any | null> => {
  try {
    const clerkUser = await currentUser();
    
    if (!clerkUser) {
      throw new Error('User not authenticated');
    }

    return await getUserFinancialData(clerkUser.id);
  } catch (error) {
    console.error('Failed to get user financial data:', error);
    return null;
  }
};

// Permissions management functions
export const getUserPermissions = async (): Promise<any | null> => {
  try {
    const clerkUser = await currentUser();
    
    if (!clerkUser) {
      throw new Error('User not authenticated');
    }

    const metadata = clerkUser.privateMetadata as ClerkUserMetadata & {
      permissions?: any;
      permissionsLastUpdated?: string;
    };

    return {
      permissions: metadata.permissions || null,
      lastUpdated: metadata.permissionsLastUpdated || null
    };
  } catch (error) {
    console.error('Failed to get user permissions:', error);
    return null;
  }
};

export const updateUserPermissions = async (permissions: any): Promise<void> => {
  try {
    const clerkUser = await currentUser();
    
    if (!clerkUser) {
      throw new Error('User not authenticated');
    }

    const currentMetadata = clerkUser.privateMetadata as ClerkUserMetadata;
    
    const client = await clerkClient();
    await client.users.updateUserMetadata(clerkUser.id, {
      privateMetadata: {
        ...currentMetadata,
        permissions,
        permissionsLastUpdated: new Date().toISOString(),
        permissionsVersion: '1.0.0'
      }
    });
  } catch (error) {
    console.error('Failed to update user permissions:', error);
    throw new Error('Unable to update permissions');
  }
};

// Check if user data has been migrated
export const checkUserMigrationStatus = async (): Promise<MigrationStatus | null> => {
  try {
    const clerkUser = await currentUser();
    
    if (!clerkUser) {
      return null;
    }

    return await checkMigrationStatus(clerkUser.id);
  } catch (error) {
    console.error('Failed to check migration status:', error);
    return null;
  }
};

// Legacy compatibility functions (deprecated)
export const logoutUser = async (): Promise<void> => {
  console.warn('logoutUser is deprecated. Use Clerk\'s signOut() instead.');
};

export const setUser = (user: User): void => {
  console.warn('setUser is deprecated. User data is managed by Clerk.');
};

export const removeToken = (): void => {
  console.warn('removeToken is deprecated. Tokens are managed by Clerk.');
};

export const getToken = async (): Promise<string | null> => {
  try {
    const { getToken } = await auth();
    return await getToken();
  } catch (error) {
    console.error('Failed to get token:', error);
    return null;
  }
};

export const setToken = (token: string): void => {
  console.warn('setToken is deprecated. Tokens are managed by Clerk.');
};