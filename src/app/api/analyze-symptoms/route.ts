import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || '');

export async function POST(request: NextRequest) {
  try {
    const { symptoms, severity, duration, additionalNotes } = await request.json();

    if (!symptoms || symptoms.trim().length === 0) {
      return NextResponse.json(
        { error: 'Symptoms description is required' },
        { status: 400 }
      );
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `
You are a medical AI assistant specializing in migrant worker health in Kerala, India. 
Analyze the following symptoms and provide a detailed medical assessment.

PATIENT INFORMATION:
- Symptoms: ${symptoms}
- Severity: ${severity}
- Duration: ${duration || 'Not specified'}
- Additional Notes: ${additionalNotes || 'None'}

Please provide:
1. POSSIBLE CONDITIONS: List 3-5 most likely medical conditions based on symptoms
2. URGENCY LEVEL: Rate as Low/Medium/High/Emergency
3. RECOMMENDED ACTIONS: Immediate steps the patient should take
4. PREVENTION ADVICE: How to prevent worsening or spread
5. RED FLAGS: Symptoms that would require immediate medical attention

Consider common health issues among migrant workers in Kerala such as:
- Vector-borne diseases (dengue, malaria, chikungunya)
- Heat-related illnesses
- Respiratory infections
- Gastrointestinal issues
- Work-related injuries
- Skin conditions

Format your response in clear, simple language that can be understood by someone with basic health literacy.
Be empathetic but professional. Do not provide definitive diagnoses - always recommend consulting a healthcare provider.
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const analysis = response.text();

    return NextResponse.json({
      analysis: analysis,
      timestamp: new Date().toISOString(),
      urgencyDetected: analysis.toLowerCase().includes('emergency') || 
                      analysis.toLowerCase().includes('urgent') ||
                      analysis.toLowerCase().includes('immediate medical')
    });

  } catch (error) {
    console.error('Error in symptom analysis:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to analyze symptoms',
        analysis: 'Unable to analyze symptoms at this time. Please consult with a healthcare provider directly if you are experiencing concerning symptoms.'
      },
      { status: 500 }
    );
  }
}