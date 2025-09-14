import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/api-auth';
import { 
  getAvailableTemplates, 
  getTemplate, 
  findTemplatesByCriteria,
  recommendTemplate,
  generateFinancialDataFromTemplate,
  type FinancialTemplate 
} from '@/lib/financial-templates';
import { generateAndStoreFinancialData } from '@/lib/migration';
import { getCurrentUser } from '@/lib/auth';

// GET - Get available templates or specific template
async function handleGetTemplates(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const templateKey = searchParams.get('key');
    const profileType = searchParams.get('profileType') as 'conservative' | 'balanced' | 'aggressive' | null;
    const minRisk = searchParams.get('minRisk');
    const maxRisk = searchParams.get('maxRisk');
    const experience = searchParams.get('experience') as 'beginner' | 'intermediate' | 'advanced' | null;
    const recommend = searchParams.get('recommend') === 'true';

    // Get specific template
    if (templateKey) {
      const template = getTemplate(templateKey);
      if (!template) {
        return NextResponse.json(
          { error: 'Template not found' },
          { status: 404 }
        );
      }
      return NextResponse.json({
        success: true,
        template
      });
    }

    // Get recommendation
    if (recommend) {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
        );
      }

      const recommendedKey = recommendTemplate({
        position: user.profile.position,
        // Add more characteristics based on user data
      });

      const recommendedTemplate = recommendedKey ? getTemplate(recommendedKey) : null;

      return NextResponse.json({
        success: true,
        recommendedKey,
        recommendedTemplate
      });
    }

    // Filter templates by criteria
    if (profileType || minRisk || maxRisk || experience) {
      const criteria: any = {};
      
      if (profileType) criteria.profileType = profileType;
      if (experience) criteria.investmentExperience = experience;
      if (minRisk || maxRisk) {
        criteria.riskTolerance = {};
        if (minRisk) criteria.riskTolerance.min = parseInt(minRisk);
        if (maxRisk) criteria.riskTolerance.max = parseInt(maxRisk);
      }

      const filteredTemplates = findTemplatesByCriteria(criteria);
      return NextResponse.json({
        success: true,
        templates: filteredTemplates
      });
    }

    // Get all templates
    const templates = getAvailableTemplates();
    return NextResponse.json({
      success: true,
      templates
    });
  } catch (error) {
    console.error('Error getting templates:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Apply template to user's financial data
async function handleApplyTemplate(request: NextRequest) {
  try {
    const userId = (request as any).userId;
    const body = await request.json();
    
    if (!body.templateKey) {
      return NextResponse.json(
        { error: 'Template key is required' },
        { status: 400 }
      );
    }

    const { templateKey, customizations } = body;

    // Generate data from template
    const result = generateFinancialDataFromTemplate(templateKey, customizations);
    
    if (!result) {
      return NextResponse.json(
        { error: 'Invalid template key' },
        { status: 400 }
      );
    }

    // Store the generated data
    const financialData = await generateAndStoreFinancialData(userId, result.profile);
    
    if (!financialData) {
      return NextResponse.json(
        { error: 'Failed to store financial data' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: financialData,
      profile: result.profile,
      templateKey,
      message: 'Template applied successfully'
    });
  } catch (error) {
    console.error('Error applying template:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGetTemplates);
export const POST = withAuth(handleApplyTemplate);