// Financial data templates for different user profiles
import type { UserFinancialProfile, FinancialData } from './migration';

export interface FinancialTemplate {
  name: string;
  description: string;
  profile: UserFinancialProfile;
  dataRanges: {
    assets: { min: number; max: number };
    liabilities: { min: number; max: number };
    monthlySpending: { min: number; max: number };
    epfBalance: { min: number; max: number };
    creditScore: { min: number; max: number };
    investments: { min: number; max: number };
  };
  characteristics: string[];
}

// Predefined financial templates
export const FINANCIAL_TEMPLATES: Record<string, FinancialTemplate> = {
  youngProfessional: {
    name: 'Young Professional',
    description: 'Early career professional building initial wealth',
    profile: {
      profileType: 'balanced',
      riskTolerance: 6,
      investmentExperience: 'intermediate',
      financialGoals: ['Emergency Fund', 'Investment Growth', 'Career Development']
    },
    dataRanges: {
      assets: { min: 150000, max: 500000 },
      liabilities: { min: 80000, max: 300000 },
      monthlySpending: { min: 30000, max: 60000 },
      epfBalance: { min: 200000, max: 800000 },
      creditScore: { min: 650, max: 750 },
      investments: { min: 50000, max: 200000 }
    },
    characteristics: [
      'Building emergency fund',
      'Moderate investment portfolio',
      'Focus on career growth',
      'Learning investment strategies'
    ]
  },

  conservativeSaver: {
    name: 'Conservative Saver',
    description: 'Risk-averse individual focused on capital preservation',
    profile: {
      profileType: 'conservative',
      riskTolerance: 3,
      investmentExperience: 'beginner',
      financialGoals: ['Emergency Fund', 'Retirement Planning', 'Capital Preservation']
    },
    dataRanges: {
      assets: { min: 300000, max: 1000000 },
      liabilities: { min: 20000, max: 200000 },
      monthlySpending: { min: 25000, max: 50000 },
      epfBalance: { min: 800000, max: 2500000 },
      creditScore: { min: 720, max: 850 },
      investments: { min: 100000, max: 400000 }
    },
    characteristics: [
      'Large emergency fund',
      'Low-risk investments',
      'Excellent credit score',
      'Minimal debt'
    ]
  },

  aggressiveInvestor: {
    name: 'Aggressive Investor',
    description: 'High-risk, high-reward investment strategy',
    profile: {
      profileType: 'aggressive',
      riskTolerance: 9,
      investmentExperience: 'advanced',
      financialGoals: ['High Returns', 'Portfolio Diversification', 'Wealth Maximization']
    },
    dataRanges: {
      assets: { min: 800000, max: 3000000 },
      liabilities: { min: 200000, max: 1000000 },
      monthlySpending: { min: 60000, max: 150000 },
      epfBalance: { min: 1500000, max: 5000000 },
      creditScore: { min: 600, max: 750 },
      investments: { min: 500000, max: 2000000 }
    },
    characteristics: [
      'High investment allocation',
      'Leveraged positions',
      'Alternative investments',
      'Higher spending lifestyle'
    ]
  },

  familyPlanner: {
    name: 'Family Planner',
    description: 'Family-focused financial planning with education and home goals',
    profile: {
      profileType: 'balanced',
      riskTolerance: 5,
      investmentExperience: 'intermediate',
      financialGoals: ['Education Fund', 'Home Purchase', 'Retirement Planning', 'Family Security']
    },
    dataRanges: {
      assets: { min: 400000, max: 1200000 },
      liabilities: { min: 150000, max: 600000 },
      monthlySpending: { min: 45000, max: 90000 },
      epfBalance: { min: 600000, max: 2000000 },
      creditScore: { min: 680, max: 800 },
      investments: { min: 200000, max: 600000 }
    },
    characteristics: [
      'Education savings plan',
      'Home mortgage',
      'Family insurance coverage',
      'Balanced investment approach'
    ]
  },

  retirementFocused: {
    name: 'Retirement Focused',
    description: 'Pre-retirement individual maximizing retirement savings',
    profile: {
      profileType: 'conservative',
      riskTolerance: 4,
      investmentExperience: 'advanced',
      financialGoals: ['Retirement Planning', 'Healthcare Fund', 'Legacy Planning']
    },
    dataRanges: {
      assets: { min: 1000000, max: 4000000 },
      liabilities: { min: 50000, max: 300000 },
      monthlySpending: { min: 40000, max: 80000 },
      epfBalance: { min: 2000000, max: 8000000 },
      creditScore: { min: 750, max: 850 },
      investments: { min: 800000, max: 2500000 }
    },
    characteristics: [
      'Maximum EPF contributions',
      'Conservative portfolio shift',
      'Healthcare planning',
      'Estate planning considerations'
    ]
  },

  entrepreneur: {
    name: 'Entrepreneur',
    description: 'Business owner with variable income and high growth potential',
    profile: {
      profileType: 'aggressive',
      riskTolerance: 8,
      investmentExperience: 'advanced',
      financialGoals: ['Business Growth', 'Alternative Investments', 'Tax Optimization', 'Wealth Building']
    },
    dataRanges: {
      assets: { min: 600000, max: 2500000 },
      liabilities: { min: 300000, max: 1200000 },
      monthlySpending: { min: 50000, max: 120000 },
      epfBalance: { min: 400000, max: 1500000 },
      creditScore: { min: 620, max: 780 },
      investments: { min: 400000, max: 1500000 }
    },
    characteristics: [
      'Business investments',
      'Variable income streams',
      'Tax optimization strategies',
      'Higher risk tolerance'
    ]
  },

  minimalist: {
    name: 'Minimalist Investor',
    description: 'Simple, low-maintenance investment approach',
    profile: {
      profileType: 'balanced',
      riskTolerance: 5,
      investmentExperience: 'beginner',
      financialGoals: ['Simplicity', 'Index Fund Investing', 'Retirement Planning']
    },
    dataRanges: {
      assets: { min: 200000, max: 800000 },
      liabilities: { min: 30000, max: 200000 },
      monthlySpending: { min: 20000, max: 45000 },
      epfBalance: { min: 400000, max: 1500000 },
      creditScore: { min: 700, max: 820 },
      investments: { min: 150000, max: 500000 }
    },
    characteristics: [
      'Index fund focus',
      'Low fees priority',
      'Simple portfolio',
      'Minimal maintenance'
    ]
  }
};

/**
 * Generate financial data using a specific template
 */
export function generateFinancialDataFromTemplate(
  templateKey: string,
  customizations?: Partial<UserFinancialProfile>
): { profile: UserFinancialProfile; data: FinancialData } | null {
  const template = FINANCIAL_TEMPLATES[templateKey];
  
  if (!template) {
    console.error('Template not found:', templateKey);
    return null;
  }

  // Apply customizations to profile
  const profile: UserFinancialProfile = {
    ...template.profile,
    ...customizations
  };

  // Generate data within template ranges
  const ranges = template.dataRanges;
  
  const assets = Math.floor(
    ranges.assets.min + Math.random() * (ranges.assets.max - ranges.assets.min)
  );
  
  const liabilities = Math.floor(
    ranges.liabilities.min + Math.random() * (ranges.liabilities.max - ranges.liabilities.min)
  );
  
  const monthlySpending = Math.floor(
    ranges.monthlySpending.min + Math.random() * (ranges.monthlySpending.max - ranges.monthlySpending.min)
  );
  
  const epfBalance = Math.floor(
    ranges.epfBalance.min + Math.random() * (ranges.epfBalance.max - ranges.epfBalance.min)
  );
  
  const creditScore = Math.floor(
    ranges.creditScore.min + Math.random() * (ranges.creditScore.max - ranges.creditScore.min)
  );
  
  const investments = Math.floor(
    ranges.investments.min + Math.random() * (ranges.investments.max - ranges.investments.min)
  );

  const data: FinancialData = {
    assets,
    liabilities,
    monthlySpending,
    epfBalance,
    creditScore,
    investments,
    lastUpdated: new Date().toISOString()
  };

  return { profile, data };
}

/**
 * Get all available template names and descriptions
 */
export function getAvailableTemplates(): Array<{
  key: string;
  name: string;
  description: string;
  characteristics: string[];
}> {
  return Object.entries(FINANCIAL_TEMPLATES).map(([key, template]) => ({
    key,
    name: template.name,
    description: template.description,
    characteristics: template.characteristics
  }));
}

/**
 * Get template by key
 */
export function getTemplate(key: string): FinancialTemplate | null {
  return FINANCIAL_TEMPLATES[key] || null;
}

/**
 * Find templates matching specific criteria
 */
export function findTemplatesByCriteria(criteria: {
  profileType?: UserFinancialProfile['profileType'];
  riskTolerance?: { min?: number; max?: number };
  investmentExperience?: UserFinancialProfile['investmentExperience'];
}): Array<{ key: string; template: FinancialTemplate }> {
  return Object.entries(FINANCIAL_TEMPLATES).filter(([key, template]) => {
    if (criteria.profileType && template.profile.profileType !== criteria.profileType) {
      return false;
    }
    
    if (criteria.riskTolerance) {
      const risk = template.profile.riskTolerance;
      if (criteria.riskTolerance.min && risk < criteria.riskTolerance.min) {
        return false;
      }
      if (criteria.riskTolerance.max && risk > criteria.riskTolerance.max) {
        return false;
      }
    }
    
    if (criteria.investmentExperience && 
        template.profile.investmentExperience !== criteria.investmentExperience) {
      return false;
    }
    
    return true;
  }).map(([key, template]) => ({ key, template }));
}

/**
 * Recommend template based on user characteristics
 */
export function recommendTemplate(userCharacteristics: {
  age?: number;
  position?: string;
  hasFamily?: boolean;
  isEntrepreneur?: boolean;
  prefersSimplicity?: boolean;
  nearRetirement?: boolean;
}): string | null {
  const { age, position, hasFamily, isEntrepreneur, prefersSimplicity, nearRetirement } = userCharacteristics;
  
  // Near retirement
  if (nearRetirement || (age && age >= 55)) {
    return 'retirementFocused';
  }
  
  // Entrepreneur
  if (isEntrepreneur || (position && position.toLowerCase().includes('founder'))) {
    return 'entrepreneur';
  }
  
  // Family planner
  if (hasFamily) {
    return 'familyPlanner';
  }
  
  // Prefers simplicity
  if (prefersSimplicity) {
    return 'minimalist';
  }
  
  // Young professional
  if (age && age < 35) {
    return 'youngProfessional';
  }
  
  // Financial professional (aggressive)
  if (position && (position.toLowerCase().includes('analyst') || 
                   position.toLowerCase().includes('financial'))) {
    return 'aggressiveInvestor';
  }
  
  // Default to conservative for unknown profiles
  return 'conservativeSaver';
}

export default {
  FINANCIAL_TEMPLATES,
  generateFinancialDataFromTemplate,
  getAvailableTemplates,
  getTemplate,
  findTemplatesByCriteria,
  recommendTemplate
};