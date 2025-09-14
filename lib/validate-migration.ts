// Validation script for migration utilities
import { 
  generateFinancialData, 
  generateDefaultFinancialProfile, 
  validateFinancialData,
  type UserFinancialProfile 
} from './migration';
import type { User } from './auth';

// Mock user data for validation
const mockUser: User = {
  id: 'test-user-001',
  name: 'Test User',
  email: 'test@example.com',
  role: 'user',
  preferences: {
    theme: 'light',
    currency: 'USD',
    notifications: true
  },
  profile: {
    company: 'Test Corp',
    position: 'Financial Analyst',
    phone: '+1 (555) 123-4567',
    location: 'Test City'
  }
};

/**
 * Validate migration utilities functionality
 */
export function validateMigrationUtilities(): {
  success: boolean;
  results: string[];
  errors: string[];
} {
  const results: string[] = [];
  const errors: string[] = [];

  try {
    // Test 1: Generate default financial profile
    results.push('Testing generateDefaultFinancialProfile...');
    const profile = generateDefaultFinancialProfile(mockUser);
    
    if (profile.profileType === 'aggressive' && 
        profile.riskTolerance >= 7 && 
        profile.riskTolerance <= 10 &&
        profile.investmentExperience === 'advanced') {
      results.push('✓ Financial profile generation works correctly for analyst');
    } else {
      errors.push('✗ Financial profile generation failed for analyst');
    }

    // Test 2: Generate financial data for different profiles
    results.push('Testing generateFinancialData...');
    
    const conservativeProfile: UserFinancialProfile = {
      profileType: 'conservative',
      riskTolerance: 3,
      investmentExperience: 'beginner',
      financialGoals: ['Emergency Fund', 'Retirement Planning']
    };

    const conservativeData = generateFinancialData(conservativeProfile);
    
    if (validateFinancialData(conservativeData) &&
        conservativeData.assets >= 200000 &&
        conservativeData.assets <= 800000 &&
        conservativeData.creditScore >= 700) {
      results.push('✓ Conservative financial data generation works correctly');
    } else {
      errors.push('✗ Conservative financial data generation failed');
    }

    const aggressiveProfile: UserFinancialProfile = {
      profileType: 'aggressive',
      riskTolerance: 9,
      investmentExperience: 'advanced',
      financialGoals: ['High Returns', 'Portfolio Diversification']
    };

    const aggressiveData = generateFinancialData(aggressiveProfile);
    
    if (validateFinancialData(aggressiveData) &&
        aggressiveData.assets >= 500000 &&
        aggressiveData.investments >= 400000) {
      results.push('✓ Aggressive financial data generation works correctly');
    } else {
      errors.push('✗ Aggressive financial data generation failed');
    }

    // Test 3: Validate data structure validation
    results.push('Testing validateFinancialData...');
    
    const validData = {
      assets: 500000,
      liabilities: 200000,
      monthlySpending: 40000,
      epfBalance: 1000000,
      creditScore: 750,
      investments: 300000,
      lastUpdated: new Date().toISOString()
    };

    if (validateFinancialData(validData)) {
      results.push('✓ Financial data validation works for valid data');
    } else {
      errors.push('✗ Financial data validation failed for valid data');
    }

    const invalidData = {
      assets: '500000', // string instead of number
      liabilities: 200000
      // missing required fields
    };

    if (!validateFinancialData(invalidData)) {
      results.push('✓ Financial data validation correctly rejects invalid data');
    } else {
      errors.push('✗ Financial data validation incorrectly accepted invalid data');
    }

    // Test 4: Generate multiple data sets to ensure randomness
    results.push('Testing data randomness...');
    
    const data1 = generateFinancialData(conservativeProfile);
    const data2 = generateFinancialData(conservativeProfile);

    if (data1.assets !== data2.assets || data1.investments !== data2.investments) {
      results.push('✓ Financial data generation produces random results');
    } else {
      errors.push('✗ Financial data generation produces identical results (low probability but possible)');
    }

    // Test 5: Profile type determination
    results.push('Testing profile type determination...');
    
    const salesUser = {
      ...mockUser,
      profile: { ...mockUser.profile, position: 'Sales Representative' }
    };
    
    const salesProfile = generateDefaultFinancialProfile(salesUser);
    
    if (salesProfile.profileType === 'conservative' && 
        salesProfile.riskTolerance >= 1 && 
        salesProfile.riskTolerance <= 4) {
      results.push('✓ Profile type determination works for non-financial roles');
    } else {
      errors.push(`✗ Profile type determination failed for non-financial roles. Got: ${salesProfile.profileType}, risk: ${salesProfile.riskTolerance}`);
    }

    // Test manager classification
    const managerUser = {
      ...mockUser,
      profile: { ...mockUser.profile, position: 'Marketing Manager' }
    };
    
    const managerProfile = generateDefaultFinancialProfile(managerUser);
    
    if (managerProfile.profileType === 'balanced' && 
        managerProfile.riskTolerance >= 4 && 
        managerProfile.riskTolerance <= 7) {
      results.push('✓ Profile type determination works for manager roles');
    } else {
      errors.push(`✗ Profile type determination failed for manager roles. Got: ${managerProfile.profileType}, risk: ${managerProfile.riskTolerance}`);
    }

    return {
      success: errors.length === 0,
      results,
      errors
    };

  } catch (error) {
    errors.push(`Validation failed with error: ${error}`);
    return {
      success: false,
      results,
      errors
    };
  }
}

// Run validation if this file is executed directly
if (require.main === module) {
  const validation = validateMigrationUtilities();
  
  console.log('Migration Utilities Validation Results:');
  console.log('=====================================');
  
  validation.results.forEach(result => console.log(result));
  
  if (validation.errors.length > 0) {
    console.log('\nErrors:');
    validation.errors.forEach(error => console.log(error));
  }
  
  console.log(`\nValidation ${validation.success ? 'PASSED' : 'FAILED'}`);
}