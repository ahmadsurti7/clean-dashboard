// Demo script to showcase migration utilities functionality
import { 
  generateFinancialData, 
  generateDefaultFinancialProfile, 
  validateFinancialData,
  type UserFinancialProfile,
  type FinancialData 
} from './migration';
import type { User } from './auth';

// Sample users for demonstration
const sampleUsers: User[] = [
  {
    id: 'user-001',
    name: 'Alice Johnson',
    email: 'alice@example.com',
    role: 'user',
    preferences: { theme: 'light', currency: 'USD', notifications: true },
    profile: {
      company: 'FinTech Corp',
      position: 'Financial Analyst',
      phone: '+1 (555) 123-4567',
      location: 'New York, NY'
    }
  },
  {
    id: 'user-002',
    name: 'Bob Smith',
    email: 'bob@example.com',
    role: 'user',
    preferences: { theme: 'dark', currency: 'USD', notifications: false },
    profile: {
      company: 'Marketing Inc',
      position: 'Marketing Manager',
      phone: '+1 (555) 234-5678',
      location: 'Los Angeles, CA'
    }
  },
  {
    id: 'user-003',
    name: 'Carol Davis',
    email: 'carol@example.com',
    role: 'user',
    preferences: { theme: 'light', currency: 'EUR', notifications: true },
    profile: {
      company: 'Retail Store',
      position: 'Sales Associate',
      phone: '+1 (555) 345-6789',
      location: 'Chicago, IL'
    }
  }
];

/**
 * Demonstrate financial profile generation for different user types
 */
function demonstrateProfileGeneration(): void {
  console.log('=== Financial Profile Generation Demo ===\n');

  sampleUsers.forEach((user, index) => {
    console.log(`User ${index + 1}: ${user.name}`);
    console.log(`Position: ${user.profile.position}`);
    
    const profile = generateDefaultFinancialProfile(user);
    console.log(`Generated Profile:`, {
      profileType: profile.profileType,
      riskTolerance: profile.riskTolerance,
      investmentExperience: profile.investmentExperience,
      financialGoals: profile.financialGoals
    });
    
    console.log('---\n');
  });
}

/**
 * Demonstrate financial data generation for different profiles
 */
function demonstrateFinancialDataGeneration(): void {
  console.log('=== Financial Data Generation Demo ===\n');

  const profiles: UserFinancialProfile[] = [
    {
      profileType: 'conservative',
      riskTolerance: 2,
      investmentExperience: 'beginner',
      financialGoals: ['Emergency Fund', 'Retirement Planning']
    },
    {
      profileType: 'balanced',
      riskTolerance: 5,
      investmentExperience: 'intermediate',
      financialGoals: ['Wealth Building', 'Investment Growth']
    },
    {
      profileType: 'aggressive',
      riskTolerance: 9,
      investmentExperience: 'advanced',
      financialGoals: ['High Returns', 'Alternative Investments']
    }
  ];

  profiles.forEach((profile, index) => {
    console.log(`Profile ${index + 1}: ${profile.profileType.toUpperCase()}`);
    console.log(`Risk Tolerance: ${profile.riskTolerance}/10`);
    
    const financialData = generateFinancialData(profile);
    
    console.log('Generated Financial Data:');
    console.log(`  Assets: $${financialData.assets.toLocaleString()}`);
    console.log(`  Liabilities: $${financialData.liabilities.toLocaleString()}`);
    console.log(`  Net Worth: $${(financialData.assets - financialData.liabilities).toLocaleString()}`);
    console.log(`  Monthly Spending: $${financialData.monthlySpending.toLocaleString()}`);
    console.log(`  EPF Balance: $${financialData.epfBalance.toLocaleString()}`);
    console.log(`  Credit Score: ${financialData.creditScore}`);
    console.log(`  Investments: $${financialData.investments.toLocaleString()}`);
    console.log(`  Last Updated: ${financialData.lastUpdated}`);
    
    // Validate the generated data
    const isValid = validateFinancialData(financialData);
    console.log(`  Data Valid: ${isValid ? '✓' : '✗'}`);
    
    console.log('---\n');
  });
}

/**
 * Demonstrate complete user migration workflow
 */
function demonstrateCompleteWorkflow(): void {
  console.log('=== Complete Migration Workflow Demo ===\n');

  sampleUsers.forEach((user, index) => {
    console.log(`Processing User ${index + 1}: ${user.name}`);
    
    // Step 1: Generate financial profile
    const profile = generateDefaultFinancialProfile(user);
    console.log(`Step 1 - Profile Generated: ${profile.profileType} (Risk: ${profile.riskTolerance}/10)`);
    
    // Step 2: Generate financial data
    const financialData = generateFinancialData(profile);
    console.log(`Step 2 - Financial Data Generated: Net Worth $${(financialData.assets - financialData.liabilities).toLocaleString()}`);
    
    // Step 3: Validate data
    const isValid = validateFinancialData(financialData);
    console.log(`Step 3 - Data Validation: ${isValid ? 'PASSED' : 'FAILED'}`);
    
    console.log(`Migration Status: ${isValid ? 'READY FOR STORAGE' : 'NEEDS REVIEW'}`);
    console.log('---\n');
  });
}

/**
 * Run all demonstrations
 */
function runDemo(): void {
  console.log('🚀 Migration Utilities Demonstration\n');
  console.log('This demo showcases the user data migration utilities and financial data generator.\n');
  
  demonstrateProfileGeneration();
  demonstrateFinancialDataGeneration();
  demonstrateCompleteWorkflow();
  
  console.log('✅ Demo completed successfully!');
  console.log('\nKey Features Demonstrated:');
  console.log('- Automatic financial profile generation based on user data');
  console.log('- Realistic financial data generation with risk-based adjustments');
  console.log('- Data validation and error handling');
  console.log('- Complete migration workflow simulation');
}

// Run demo if this file is executed directly
if (require.main === module) {
  runDemo();
}

export { runDemo };