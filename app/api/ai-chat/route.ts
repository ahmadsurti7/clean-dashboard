import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { auth } from '@clerk/nextjs/server';

// Simple AI chat endpoint that works
export async function POST(request: NextRequest) {
  try {
    console.log('AI Chat endpoint called');
    
    // Check authentication
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    console.log('Request body:', body);

    if (!body.message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    const { message, permissions } = body;

    // Generate AI response using Gemini
    const aiResponse = await generateGeminiResponse(message, permissions || {});

    return NextResponse.json({
      success: true,
      response: aiResponse,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error in AI chat:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: (error as any)?.message },
      { status: 500 }
    );
  }
}

// Gemini AI response generator
async function generateGeminiResponse(message: string, permissions: any): Promise<string> {
  try {
    // Check if API key is available
    if (!process.env.GEMINI_API_KEY) {
      console.error('GEMINI_API_KEY is not set in environment variables');
      return "I'm sorry, but I'm not properly configured right now. Please check the API key setup.";
    }

    console.log('Initializing Gemini AI...');
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });

    // Build a simple prompt
    const prompt = `You are FinAI, a helpful financial assistant. 

User permissions: ${Object.keys(permissions).filter(key => permissions[key]).join(', ') || 'none granted'}

User question: ${message}

Please provide a helpful financial response. If the user hasn't granted permissions to specific financial data, politely explain what permissions would be needed for more personalized advice. Keep responses conversational and helpful.`;

    console.log('Sending request to Gemini API...');
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();
    
    console.log('Gemini API response received successfully');
    return text;

  } catch (error) {
    console.error('Error generating Gemini response:', error);
    
    // Return a helpful fallback message
    return "I'm having trouble connecting to my AI service right now. Please try again in a moment. In the meantime, I'd be happy to help with general financial questions if you'd like to try asking something else!";
  }
}