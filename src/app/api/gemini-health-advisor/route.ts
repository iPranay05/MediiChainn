import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

export async function POST(request: Request) {
  try {
    const { message } = await request.json();

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // Get Google API key from environment variables
    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;

    if (!apiKey) {
      console.error('Google Gemini API key not configured');
      return NextResponse.json(
        { error: 'Google Gemini API key not configured' },
        { status: 500 }
      );
    }

    console.log('Calling Gemini AI with message:', message);

    try {
      // Initialize Gemini AI with the same configuration as other services
      const genAI = new GoogleGenerativeAI(apiKey);
      
      // Use the same model as other AI services (gemini-2.5-flash)
      const model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.8,
          maxOutputTokens: 1024,
        },
      });

      const prompt = `You are an advanced AI health advisor integrated with MediChain's healthcare platform. You provide evidence-based health information and guidance while maintaining the highest standards of medical ethics.

CAPABILITIES:
- General health information and wellness advice
- Symptom guidance (not diagnosis)
- Preventive care recommendations
- Health lifestyle suggestions
- Medical terminology explanations
- Healthcare navigation assistance

GUIDELINES:
1. Provide accurate, evidence-based health information
2. Always emphasize the importance of professional medical consultation
3. Never diagnose conditions or prescribe specific treatments
4. Offer supportive, empathetic responses
5. Include relevant disclaimers about professional medical care
6. Suggest when immediate medical attention may be needed

IMPORTANT DISCLAIMERS:
- This advice is for informational purposes only
- Always consult healthcare professionals for personalized medical advice
- In emergencies, contact emergency services immediately
- This AI cannot replace professional medical diagnosis or treatment

USER QUERY: ${message}

Please provide a helpful, informative response that addresses the user's health-related question while following all the guidelines above.`;

      const result = await model.generateContent(prompt);
      const response = result.response;
      const outputText = response.text();
      
      console.log('Gemini AI response:', outputText);

      return NextResponse.json({ 
        success: true,
        response: { 
          output: outputText,
          timestamp: new Date().toISOString(),
          model: 'gemini-2.5-flash',
          disclaimer: "This information is for educational purposes only and should not replace professional medical advice. Always consult with a qualified healthcare professional for personalized medical guidance."
        } 
      });
      
    } catch (error: unknown) {
      console.error('Error with Gemini AI:', error);
      
      // Return a helpful fallback response if the API call fails
      return NextResponse.json(
        { 
          success: false,
          response: { 
            output: "I'm currently experiencing technical difficulties connecting to my knowledge base. As a health advisor, I'd recommend consulting with a healthcare professional for any specific health concerns. They can provide personalized advice based on your individual situation. If you're experiencing a medical emergency, please contact emergency services immediately.",
            timestamp: new Date().toISOString(),
            model: 'gemini-2.5-flash',
            disclaimer: "This system is temporarily unavailable. Always consult with healthcare professionals for medical advice."
          },
          error: "AI service temporarily unavailable"
        },
        { status: 200 }
      );
    }
  } catch (error: unknown) {
    console.error('Error processing request:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { 
        success: false,
        error: `Internal server error: ${errorMessage}`,
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
}
