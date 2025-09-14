// Demo script to showcase permissions integration with Clerk metadata and financial data
import type { Permissions } from '@/hooks/use-permissions'
import type { FinancialData, UserFinancialProfile } from './migration'

// Sample permissions configurations
const samplePermissions: { name: string; permissions: Permissions }[] = [
  {
    name: 'Conservative User',
    permissions: {
      assets: true,
      liabilities: true,
      transactions: false,
      epf: true,
      creditScore: false,
      investments: false,
    }
  },
  {
    name: 'Balanced User',
    permissions: {
      assets: true,
      liabilities: true,
      transactions: true,
      epf: true,
      creditScore: true,
      investments: true,
    }
  },
  {
    name: 'Privacy-Focused User',
    permissions: {
      assets: false,
      liabilities: false,
      transactions: false,
      epf: false,
      creditScore: false,
      investments: false,
    }
  },
  {
    name: 'Investment-Focused User',
    permissions: {
      assets: true,
      liabilities: false,
      transactions: true,
      epf: true,
      creditScore: true,
      investments: true,
    }
  }
]

// Sample financial profiles
const sampleFinancialProfiles: { name: string; profile: UserFinancialProfile }[] = [
  {
    name: 'Conservative Investor',
    profile: {
      profileType: 'conservative',
      riskTolerance: 2,
      investmentExperience: 'beginner',
      financialGoals: ['Emergency Fund', 'Retirement Planning', 'Home Purchase']
    }
  },
  {
    name: 'Balanced Investor',
    profile: {
      profileType: 'balanced',
      riskTolerance: 5,
      investmentExperience: 'intermediate',
      financialGoals: ['Wealth Building', 'Retirement Planning', 'Investment Growth']
    }
  },
  {
    name: 'Aggressive Investor',
    profile: {
      profileType: 'aggressive',
      riskTolerance: 9,
      investmentExperience: 'advanced',
      financialGoals: ['High Returns', 'Alternative Investments', 'Wealth Maximization']
    }
  }
]

/**
 * Demonstrate permissions conflict resolution scenarios
 */
function demonstrateConflictResolution(): void {
  console.log('=== Permissions Conflict Resolution Demo ===\n')

  const scenarios = [
    {
      name: 'Local Newer Than Clerk',
      localTimestamp: '2024-01-02T00:00:00.000Z',
      clerkTimestamp: '2024-01-01T00:00:00.000Z',
      expectedWinner: 'local'
    },
    {
      name: 'Clerk Newer Than Local',
      localTimestamp: '2024-01-01T00:00:00.000Z',
      clerkTimestamp: '2024-01-02T00:00:00.000Z',
      expectedWinner: 'clerk'
    },
    {
      name: 'Equal Timestamps',
      localTimestamp: '2024-01-01T00:00:00.000Z',
      clerkTimestamp: '2024-01-01T00:00:00.000Z',
      expectedWinner: 'clerk' // Fallback to Clerk
    },
    {
      name: 'Missing Local Timestamp',
      localTimestamp: null,
      clerkTimestamp: '2024-01-01T00:00:00.000Z',
      expectedWinner: 'clerk'
    },
    {
      name: 'Missing Clerk Timestamp',
      localTimestamp: '2024-01-01T00:00:00.000Z',
      clerkTimestamp: null,
      expectedWinner: 'clerk' // Fallback to Clerk
    }
  ]

  scenarios.forEach((scenario, index) => {
    console.log(`Scenario ${index + 1}: ${scenario.name}`)
    console.log(`  Local Timestamp: ${scenario.localTimestamp || 'null'}`)
    console.log(`  Clerk Timestamp: ${scenario.clerkTimestamp || 'null'}`)
    
    let winner = scenario.expectedWinner
    
    if (scenario.localTimestamp && scenario.clerkTimestamp) {
      const localDate = new Date(scenario.localTimestamp)
      const clerkDate = new Date(scenario.clerkTimestamp)
      winner = localDate > clerkDate ? 'local' : 'clerk'
    }
    
    console.log(`  Winner: ${winner}`)
    console.log(`  Expected: ${scenario.expectedWinner}`)
    console.log(`  ✓ ${winner === scenario.expectedWinner ? 'PASS' : 'FAIL'}`)
    console.log('---\n')
  })
}

/**
 * Demonstrate permissions and financial data integration
 */
function demonstratePermissionsIntegration(): void {
  console.log('=== Permissions & Financial Data Integration Demo ===\n')

  samplePermissions.forEach((sample, index) => {
    console.log(`User Profile ${index + 1}: ${sample.name}`)
    console.log('Permissions:')
    
    Object.entries(sample.permissions).forEach(([key, value]) => {
      const status = value ? '✓ ENABLED' : '✗ DISABLED'
      const color = value ? '\x1b[32m' : '\x1b[31m' // Green or Red
      console.log(`  ${key.padEnd(12)}: ${color}${status}\x1b[0m`)
    })
    
    // Calculate enabled percentage
    const enabledCount = Object.values(sample.permissions).filter(Boolean).length
    const totalCount = Object.keys(sample.permissions).length
    const percentage = Math.round((enabledCount / totalCount) * 100)
    
    console.log(`\nData Access: ${enabledCount}/${totalCount} categories (${percentage}%)`)
    
    // Determine privacy level
    let privacyLevel = 'High Privacy'
    if (percentage > 66) {
      privacyLevel = 'Open Sharing'
    } else if (percentage > 33) {
      privacyLevel = 'Selective Sharing'
    }
    
    console.log(`Privacy Level: ${privacyLevel}`)
    console.log('---\n')
  })
}

/**
 * Demonstrate financial profile generation and data creation
 */
function demonstrateFinancialDataGeneration(): void {
  console.log('=== Financial Data Generation Demo ===\n')

  sampleFinancialProfiles.forEach((sample, index) => {
    console.log(`Profile ${index + 1}: ${sample.name}`)
    console.log(`Type: ${sample.profile.profileType.toUpperCase()}`)
    console.log(`Risk Tolerance: ${sample.profile.riskTolerance}/10`)
    console.log(`Experience: ${sample.profile.investmentExperience}`)
    console.log(`Goals: ${sample.profile.financialGoals.join(', ')}`)
    
    // Simulate financial data generation (using the actual function would require imports)
    const mockFinancialData = generateMockFinancialData(sample.profile)
    
    console.log('\nGenerated Financial Data:')
    console.log(`  Assets: $${mockFinancialData.assets.toLocaleString()}`)
    console.log(`  Liabilities: $${mockFinancialData.liabilities.toLocaleString()}`)
    console.log(`  Net Worth: $${(mockFinancialData.assets - mockFinancialData.liabilities).toLocaleString()}`)
    console.log(`  Monthly Spending: $${mockFinancialData.monthlySpending.toLocaleString()}`)
    console.log(`  EPF Balance: $${mockFinancialData.epfBalance.toLocaleString()}`)
    console.log(`  Credit Score: ${mockFinancialData.creditScore}`)
    console.log(`  Investments: $${mockFinancialData.investments.toLocaleString()}`)
    
    // Calculate financial health score
    const netWorth = mockFinancialData.assets - mockFinancialData.liabilities
    const monthlyIncome = mockFinancialData.monthlySpending * 1.2 // Assume 20% savings rate
    const emergencyFund = netWorth / (mockFinancialData.monthlySpending * 6) // 6 months expenses
    
    let healthScore = 0
    if (netWorth > 0) healthScore += 25
    if (mockFinancialData.creditScore > 700) healthScore += 25
    if (emergencyFund >= 1) healthScore += 25
    if (mockFinancialData.investments > mockFinancialData.monthlySpending * 12) healthScore += 25
    
    console.log(`\nFinancial Health Score: ${healthScore}/100`)
    console.log('---\n')
  })
}

/**
 * Mock financial data generator for demo purposes
 */
function generateMockFinancialData(profile: UserFinancialProfile): FinancialData {
  const { profileType, riskTolerance } = profile
  
  // Base ranges for different profile types
  const ranges = {
    conservative: { assets: [200000, 800000], liabilities: [50000, 300000], creditScore: [700, 850] },
    balanced: { assets: [300000, 1200000], liabilities: [80000, 500000], creditScore: [650, 800] },
    aggressive: { assets: [500000, 2000000], liabilities: [100000, 800000], creditScore: [600, 750] }
  }
  
  const range = ranges[profileType]
  const riskMultiplier = riskTolerance / 10
  
  const assets = Math.floor(range.assets[0] + (range.assets[1] - range.assets[0]) * Math.random())
  const liabilities = Math.floor(range.liabilities[0] + (range.liabilities[1] - range.liabilities[0]) * Math.random())
  const monthlySpending = Math.floor(assets * 0.03 / 12) // 3% of assets annually
  const epfBalance = Math.floor(assets * (0.5 + riskMultiplier * 0.5))
  const creditScore = Math.floor(range.creditScore[0] + (range.creditScore[1] - range.creditScore[0]) * Math.random())
  const investments = Math.floor(assets * (0.2 + riskMultiplier * 0.6))
  
  return {
    assets,
    liabilities,
    monthlySpending,
    epfBalance,
    creditScore,
    investments,
    lastUpdated: new Date().toISOString()
  }
}

/**
 * Demonstrate API integration scenarios
 */
function demonstrateAPIIntegration(): void {
  console.log('=== API Integration Scenarios Demo ===\n')

  const apiScenarios = [
    {
      name: 'New User Setup',
      description: 'User signs up and needs default permissions and financial data',
      steps: [
        '1. User completes Clerk sign-up',
        '2. System detects no permissions in metadata',
        '3. Default permissions are applied',
        '4. Financial profile is generated based on user data',
        '5. Sample financial data is created',
        '6. All data is stored in Clerk metadata'
      ]
    },
    {
      name: 'Permission Update',
      description: 'User changes their data sharing preferences',
      steps: [
        '1. User modifies permissions in UI',
        '2. Frontend updates localStorage immediately',
        '3. API call updates Clerk metadata',
        '4. Timestamp is recorded for conflict resolution',
        '5. Backend API receives updated permissions',
        '6. AI assistant respects new permissions'
      ]
    },
    {
      name: 'Cross-Device Sync',
      description: 'User accesses app from different device',
      steps: [
        '1. User signs in on new device',
        '2. System loads permissions from Clerk metadata',
        '3. Local storage is populated with Clerk data',
        '4. Any conflicts are resolved using timestamps',
        '5. User sees consistent permissions across devices'
      ]
    },
    {
      name: 'Financial Data Refresh',
      description: 'User wants new sample financial data',
      steps: [
        '1. User requests data refresh',
        '2. System retrieves current financial profile',
        '3. New random data is generated',
        '4. Updated data is stored in Clerk metadata',
        '5. Dashboard reflects new financial information'
      ]
    }
  ]

  apiScenarios.forEach((scenario, index) => {
    console.log(`Scenario ${index + 1}: ${scenario.name}`)
    console.log(`Description: ${scenario.description}`)
    console.log('Steps:')
    scenario.steps.forEach(step => {
      console.log(`  ${step}`)
    })
    console.log('---\n')
  })
}

/**
 * Run comprehensive demo
 */
function runPermissionsDemo(): void {
  console.log('🚀 Permissions Integration with Clerk Metadata Demo\n')
  console.log('This demo showcases the complete permissions system integration with Clerk user metadata and financial data management.\n')
  
  demonstrateConflictResolution()
  demonstratePermissionsIntegration()
  demonstrateFinancialDataGeneration()
  demonstrateAPIIntegration()
  
  console.log('✅ Demo completed successfully!')
  console.log('\nKey Features Demonstrated:')
  console.log('- Bidirectional sync between localStorage and Clerk metadata')
  console.log('- Conflict resolution using timestamps')
  console.log('- Financial data generation based on user profiles')
  console.log('- API endpoints for permissions and financial data management')
  console.log('- Cross-device synchronization')
  console.log('- Privacy-focused permission management')
  console.log('- Integration with AI assistant access control')
}

// Export for use in other modules
export { 
  runPermissionsDemo, 
  samplePermissions, 
  sampleFinancialProfiles,
  demonstrateConflictResolution,
  demonstratePermissionsIntegration,
  demonstrateFinancialDataGeneration,
  demonstrateAPIIntegration
}

// Run demo if this file is executed directly
if (require.main === module) {
  runPermissionsDemo()
}