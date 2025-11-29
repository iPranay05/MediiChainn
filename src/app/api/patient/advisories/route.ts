import { NextRequest, NextResponse } from 'next/server';
import { HealthAdvisory } from '@/types/advisories';

interface PersonalizedAdvisory extends HealthAdvisory {
  urgencyScore: number;
  matchesMedicalHistory: boolean;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get('patientId');
    const location = searchParams.get('location');
    const medicalHistoryParam = searchParams.get('medicalHistory');
    const medicalHistory = medicalHistoryParam ? medicalHistoryParam.split(',') : [];

    if (!patientId) {
      return NextResponse.json(
        { error: 'Patient ID is required' },
        { status: 400 }
      );
    }

    // In production, fetch advisories from database
    const advisories = await getAdvisoriesForPatient(
      patientId,
      location,
      medicalHistory
    );

    return NextResponse.json({
      success: true,
      advisories
    });
  } catch (error) {
    console.error('Error fetching patient advisories:', error);
    return NextResponse.json(
      { error: 'Failed to fetch advisories' },
      { status: 500 }
    );
  }
}

async function getAdvisoriesForPatient(
  patientId: string,
  location: string | null,
  medicalHistory: string[]
): Promise<PersonalizedAdvisory[]> {
  // Mock advisories - in production, fetch from database
  const mockAdvisories: HealthAdvisory[] = [
    {
      id: 'adv_1',
      title: 'Dengue Fever Alert in Your Area',
      description: 'Health authorities have detected a significant increase in dengue cases in the Downtown and Riverside areas. The predicted increase is 45% over the next 7 days. Please take preventive measures to avoid mosquito bites.',
      severity: 'Alert',
      diseaseType: 'Dengue',
      preventiveActions: [
        'Eliminate standing water around your home',
        'Use mosquito repellent when outdoors',
        'Wear long-sleeved clothing during peak mosquito hours (dawn and dusk)',
        'Seek medical attention if you develop fever, headache, or body aches'
      ],
      affectedArea: location || 'Downtown',
      validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      personalized: false,
      relevanceScore: 85
    },
    {
      id: 'adv_2',
      title: 'Flu Season Advisory',
      description: 'Flu activity is increasing in your region. Vaccination is recommended, especially for individuals with chronic respiratory conditions.',
      severity: 'Warning',
      diseaseType: 'Influenza',
      preventiveActions: [
        'Get vaccinated if not already done',
        'Wash hands frequently with soap and water',
        'Avoid close contact with sick individuals',
        'Stay home if you feel unwell',
        'Cover your mouth when coughing or sneezing'
      ],
      affectedArea: location || 'Citywide',
      validUntil: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      personalized: false,
      relevanceScore: 70
    },
    {
      id: 'adv_3',
      title: 'Air Quality Alert - Respiratory Precautions',
      description: 'Air quality index is elevated due to pollution. Individuals with asthma or respiratory conditions should take extra precautions.',
      severity: 'Warning',
      diseaseType: 'Respiratory',
      preventiveActions: [
        'Limit outdoor activities during peak pollution hours',
        'Use air purifiers indoors',
        'Wear N95 masks when going outside',
        'Keep rescue inhalers accessible',
        'Monitor symptoms closely'
      ],
      affectedArea: location || 'Metropolitan Area',
      validUntil: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      personalized: false,
      relevanceScore: 75
    },
    {
      id: 'adv_4',
      title: 'Gastroenteritis Outbreak Warning',
      description: 'Multiple cases of gastroenteritis have been reported in the East Valley area. Practice good hygiene to prevent infection.',
      severity: 'Info',
      diseaseType: 'Gastroenteritis',
      preventiveActions: [
        'Practice good hand hygiene',
        'Drink only safe, clean water',
        'Eat properly cooked and stored food',
        'Avoid raw or undercooked foods',
        'Seek medical attention for severe dehydration'
      ],
      affectedArea: 'East Valley',
      validUntil: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      personalized: false,
      relevanceScore: 60
    }
  ];

  // Filter by location if provided
  let filteredAdvisories = mockAdvisories;
  if (location) {
    filteredAdvisories = mockAdvisories.filter(advisory =>
      advisory.affectedArea.toLowerCase().includes(location.toLowerCase()) ||
      advisory.affectedArea.toLowerCase() === 'citywide' ||
      advisory.affectedArea.toLowerCase().includes('metropolitan')
    );
  }

  // Personalize based on medical history
  const personalizedAdvisories: PersonalizedAdvisory[] = filteredAdvisories.map(advisory => {
    const matchesMedicalHistory = checkMedicalHistoryMatch(
      advisory.diseaseType,
      medicalHistory
    );

    // Calculate urgency score
    const urgencyScore = calculateUrgencyScore(
      advisory,
      matchesMedicalHistory,
      location
    );

    // Adjust relevance score based on personalization
    let relevanceScore = advisory.relevanceScore;
    if (matchesMedicalHistory) {
      relevanceScore = Math.min(100, relevanceScore + 15);
    }
    if (location && advisory.affectedArea.toLowerCase().includes(location.toLowerCase())) {
      relevanceScore = Math.min(100, relevanceScore + 10);
    }

    return {
      ...advisory,
      urgencyScore,
      matchesMedicalHistory,
      personalized: matchesMedicalHistory,
      relevanceScore
    };
  });

  // Sort by urgency and patient risk (prioritization)
  personalizedAdvisories.sort((a, b) => {
    // First, sort by severity
    const severityOrder = { 'Critical': 4, 'Alert': 3, 'Warning': 2, 'Info': 1 };
    const severityDiff = severityOrder[b.severity] - severityOrder[a.severity];
    if (severityDiff !== 0) return severityDiff;

    // Then by urgency score
    const urgencyDiff = b.urgencyScore - a.urgencyScore;
    if (urgencyDiff !== 0) return urgencyDiff;

    // Then by relevance score
    return b.relevanceScore - a.relevanceScore;
  });

  return personalizedAdvisories;
}

function checkMedicalHistoryMatch(
  diseaseType: string,
  medicalHistory: string[]
): boolean {
  if (medicalHistory.length === 0) return false;

  const diseaseKeywords: Record<string, string[]> = {
    'Dengue': ['dengue', 'fever', 'tropical disease'],
    'Influenza': ['flu', 'influenza', 'respiratory', 'asthma', 'copd', 'lung'],
    'Respiratory': ['asthma', 'copd', 'respiratory', 'lung', 'breathing'],
    'Gastroenteritis': ['gastro', 'stomach', 'digestive', 'ibs', 'crohn'],
    'Malaria': ['malaria', 'tropical disease', 'fever']
  };

  const keywords = diseaseKeywords[diseaseType] || [];
  
  return medicalHistory.some(condition =>
    keywords.some(keyword =>
      condition.toLowerCase().includes(keyword.toLowerCase())
    )
  );
}

function calculateUrgencyScore(
  advisory: HealthAdvisory,
  matchesMedicalHistory: boolean,
  location: string | null
): number {
  let score = 0;

  // Base score from severity
  const severityScores = {
    'Critical': 90,
    'Alert': 70,
    'Warning': 50,
    'Info': 30
  };
  score += severityScores[advisory.severity];

  // Boost for medical history match
  if (matchesMedicalHistory) {
    score += 15;
  }

  // Boost for location match
  if (location && advisory.affectedArea.toLowerCase().includes(location.toLowerCase())) {
    score += 10;
  }

  // Boost for high relevance
  if (advisory.relevanceScore > 80) {
    score += 5;
  }

  // Reduce score for advisories expiring soon
  const daysUntilExpiry = Math.floor(
    (new Date(advisory.validUntil).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  if (daysUntilExpiry < 2) {
    score -= 10;
  }

  return Math.min(100, Math.max(0, score));
}
