import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

export async function POST(request: Request) {
  try {
    const { symptoms } = await request.json();

    if (!symptoms || !symptoms.trim()) {
      return NextResponse.json(
        { error: 'Symptoms description is required' },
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

    console.log('Analyzing symptoms:', symptoms);

    try {
      // Initialize Gemini AI with the same configuration as the AI agent
      const genAI = new GoogleGenerativeAI(apiKey);
      
      // Use Gemini 2.5 Flash model
      const model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        generationConfig: {
          temperature: 0.4,
          topK: 40,
          topP: 0.8,
          maxOutputTokens: 2048,
        },
      });

      const prompt = `As an advanced medical AI assistant, analyze these symptoms and provide a comprehensive assessment:

SYMPTOMS: ${symptoms}

Provide your analysis in STRICT JSON format with NO additional text, markdown, or formatting. Return ONLY the JSON object:

{
  "possibleConditions": [
    {
      "name": "condition name",
      "probability": "high/medium/low",
      "description": "brief medical description"
    }
  ],
  "severity": "mild/moderate/severe/critical",
  "urgencyLevel": "routine/urgent/emergency",
  "recommendedActions": [
    "specific action 1",
    "specific action 2"
  ],
  "seekMedicalAttention": "specific guidance on when to seek care",
  "redFlags": ["warning sign 1", "warning sign 2"],
  "homeCareTips": ["tip 1", "tip 2"],
  "followUpRecommendations": "follow-up guidance",
  "disclaimer": "This information is for educational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult with a qualified healthcare professional."
}

CRITICAL REQUIREMENTS:
1. Return ONLY valid JSON - no markdown code blocks, no explanatory text
2. List 3-5 most likely conditions based on symptoms
3. Assess severity objectively (mild/moderate/severe/critical)
4. Provide specific, actionable recommendations
5. Include red flag symptoms that require immediate attention
6. Suggest appropriate home care measures when applicable`;

      const result = await model.generateContent(prompt);
      const response = result.response;
      const outputText = response.text();

      console.log('Gemini AI response:', outputText);

      // Try to parse the JSON response
      try {
        // Clean the response - remove markdown code blocks if present
        let cleanedText = outputText.trim();
        
        // Remove markdown code blocks
        cleanedText = cleanedText.replace(/```json\s*/g, '').replace(/```\s*/g, '');
        
        // Find JSON in the response
        const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);
        let parsedResponse;
        
        if (jsonMatch) {
          parsedResponse = JSON.parse(jsonMatch[0]);
          
          // Ensure all required fields are present
          if (!parsedResponse.disclaimer) {
            parsedResponse.disclaimer = "This information is for educational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult with a qualified healthcare professional.";
          }
          
          if (!parsedResponse.possibleConditions) {
            parsedResponse.possibleConditions = [];
          }
          
          if (!parsedResponse.severity) {
            parsedResponse.severity = "unknown";
          }
          
          if (!parsedResponse.recommendedActions) {
            parsedResponse.recommendedActions = ["Consult with a healthcare professional for proper evaluation"];
          }
          
        } else {
          // If no JSON found, create a structured response from the text
          parsedResponse = {
            possibleConditions: [
              {
                name: "Multiple conditions possible",
                probability: "unknown",
                description: "Professional evaluation needed for accurate diagnosis",
                commonSymptoms: []
              }
            ],
            severity: "unknown",
            urgencyLevel: "routine",
            recommendedActions: [
              "Consult with a healthcare professional for proper evaluation",
              "Monitor symptoms and note any changes"
            ],
            seekMedicalAttention: "If symptoms persist, worsen, or you develop new concerning symptoms",
            redFlags: ["Severe pain", "Difficulty breathing", "High fever", "Loss of consciousness"],
            homeCareTips: ["Rest", "Stay hydrated", "Monitor symptoms"],
            followUpRecommendations: "Schedule an appointment with your healthcare provider",
            disclaimer: "This information is for educational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult with a qualified healthcare professional.",
            rawText: outputText
          };
        }
        
        return NextResponse.json({ 
          success: true,
          analysis: parsedResponse,
          timestamp: new Date().toISOString(),
          model: 'gemini-2.5-flash'
        });
        
      } catch (parseError) {
        console.error('Error parsing JSON response:', parseError);
        
        // Return a structured response with the raw text
        return NextResponse.json({ 
          success: true,
          analysis: {
            possibleConditions: [
              {
                name: "Analysis available",
                probability: "unknown",
                description: "Please review the detailed analysis below",
                commonSymptoms: []
              }
            ],
            severity: "unknown",
            urgencyLevel: "routine",
            recommendedActions: ["Consult with a healthcare professional for proper evaluation"],
            seekMedicalAttention: "If symptoms persist or worsen",
            redFlags: ["Severe symptoms", "Rapid deterioration", "Difficulty breathing"],
            homeCareTips: ["Rest", "Stay hydrated"],
            followUpRecommendations: "Consult with a healthcare professional",
            disclaimer: "This information is for educational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult with a qualified healthcare professional.",
            rawText: outputText
          },
          timestamp: new Date().toISOString(),
          model: 'gemini-2.5-flash'
        });
      }
      
    } catch (error) {
      console.error('Error with Gemini AI:', error);
      
      // Return a fallback response if the API call fails
      return NextResponse.json(
        { 
          success: false,
          analysis: {
            possibleConditions: [
              {
                name: "System unavailable",
                probability: "unknown",
                description: "AI analysis temporarily unavailable",
                commonSymptoms: []
              }
            ],
            severity: "unknown",
            urgencyLevel: "routine",
            recommendedActions: [
              "Consult with a healthcare professional for proper evaluation",
              "If experiencing severe symptoms, seek immediate medical attention"
            ],
            seekMedicalAttention: "If you're experiencing severe symptoms, please seek immediate medical attention",
            redFlags: ["Severe pain", "Difficulty breathing", "High fever", "Loss of consciousness"],
            homeCareTips: ["Monitor symptoms carefully", "Rest and stay hydrated"],
            followUpRecommendations: "Contact your healthcare provider",
            disclaimer: "This system is currently unavailable. The information provided is not a diagnosis. Always consult with a healthcare professional for proper medical evaluation."
          },
          error: "AI service temporarily unavailable",
          timestamp: new Date().toISOString(),
          model: 'gemini-2.5-flash'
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
