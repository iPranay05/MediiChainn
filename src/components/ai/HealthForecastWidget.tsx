"use client";

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { SurgePredictor, getMockExternalFactors, ExternalFactors, SurgePrediction } from '@/lib/ai/surge-predictor';
import { FaShieldAlt, FaExclamationTriangle, FaUsers, FaVirus, FaWind, FaCloudRain } from 'react-icons/fa';
import { EnhancedHealthForecast, OutbreakWarning, EnvironmentalRisk } from '@/types/patient';

interface HealthForecastWidgetProps {
    patientId?: string;
    location?: { latitude: number; longitude: number; city: string };
    medicalHistory?: string[];
}

function HealthForecastWidget({ patientId, location, medicalHistory = [] }: HealthForecastWidgetProps) {
    const [prediction, setPrediction] = useState<SurgePrediction | null>(null);
    const [factors, setFactors] = useState<ExternalFactors | null>(null);
    const [personalRisk, setPersonalRisk] = useState(0);
    const [enhancedForecast, setEnhancedForecast] = useState<EnhancedHealthForecast | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const initializeStaticData = () => {
            try {
                setLoading(true);
                
                // Use static mock data instead of API calls to prevent flickering
                const localFactors = getMockExternalFactors('GANESH_CHATURTHI');
                const pred = SurgePredictor.predict(localFactors);

                const socialContactsSymptoms = 2;
                const baseRisk = pred.riskLevel === 'CRITICAL' ? 80 : pred.riskLevel === 'HIGH' ? 60 : 20;
                const calculatedRisk = SurgePredictor.calculatePersonalRisk(baseRisk, socialContactsSymptoms);
                
                // Create mock enhanced forecast data
                const mockEnhancedForecast = {
                    outbreakWarnings: [
                        {
                            disease: 'Dengue Fever',
                            urgency: 'High',
                            localRisk: 75,
                            peakDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
                            symptoms: ['High fever', 'Severe headache', 'Joint pain'],
                            preventiveActions: ['Use mosquito repellent', 'Remove stagnant water', 'Seek medical attention if symptoms appear']
                        },
                        {
                            disease: 'Seasonal Flu',
                            urgency: 'Medium',
                            localRisk: 45,
                            peakDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
                            symptoms: ['Fever', 'Cough', 'Body aches'],
                            preventiveActions: ['Get vaccinated', 'Wash hands frequently', 'Avoid crowded places']
                        }
                    ],
                    environmentalRisks: [
                        {
                            type: 'air_quality',
                            description: 'High Air Pollution (AQI 180)',
                            riskLevel: 65,
                            recommendations: ['Wear N95 mask outdoors', 'Limit outdoor activities', 'Use air purifier indoors'],
                            validUntil: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
                        }
                    ],
                    recommendations: [
                        'Monitor temperature daily',
                        'Stay hydrated and avoid crowded areas',
                        'Maintain good hygiene practices',
                        'Consult doctor if symptoms persist'
                    ]
                };
                
                // Batch all state updates together - no API calls to prevent flickering
                setFactors(localFactors);
                setPrediction(pred);
                setPersonalRisk(calculatedRisk);
                setEnhancedForecast(mockEnhancedForecast);
                setLoading(false);
            } catch (error) {
                console.error('Error initializing static data:', error);
                setLoading(false);
            }
        };

        // Add a small delay to ensure stable rendering
        const timer = setTimeout(initializeStaticData, 200);
        return () => clearTimeout(timer);
    }, []); // Empty dependency array to prevent re-runs

    if (loading || !prediction || !factors) {
        return (
            <div className="h-[400px] bg-gray-100 rounded-lg flex items-center justify-center">
                <div className="text-gray-500">Loading AI Health Forecast...</div>
            </div>
        );
    }

    const getRiskColor = (score: number) => {
        if (score >= 80) return 'text-red-600';
        if (score >= 50) return 'text-orange-500';
        return 'text-green-600';
    };

    const getUrgencyColor = (urgency: string) => {
        if (urgency === 'High') return 'destructive';
        if (urgency === 'Medium') return 'default';
        return 'secondary';
    };

    return (
        <Card className="bg-gradient-to-br from-white to-blue-50 border-blue-100">
            <CardHeader className="pb-2">
                <CardTitle className="flex justify-between items-center text-lg">
                    <div className="flex items-center gap-2">
                        <FaShieldAlt className="text-blue-600" />
                        <span>AI Health Forecast</span>
                    </div>
                    <Badge variant={personalRisk > 50 ? 'destructive' : 'default'}>
                        {personalRisk > 50 ? 'HIGH RISK' : 'SAFE'}
                    </Badge>
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col gap-6">
                    {/* Score Gauge */}
                    <div className="flex flex-col md:flex-row gap-6">
                        <div className="flex-1 flex flex-col items-center justify-center text-center">
                            <div className={`text-4xl font-bold ${getRiskColor(personalRisk)}`}>
                                {personalRisk}
                            </div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wide">Personal Risk Score</p>
                            <p className="text-sm mt-1 font-medium">{prediction.predictedSurgeType}</p>
                        </div>

                        {/* Advisories */}
                        <div className="flex-[2] space-y-2">
                            <h4 className="text-sm font-semibold text-gray-700">Personal Advisories</h4>

                            {factors.crowdDensity === 'EXTREME' && (
                                <Alert className="bg-white/50">
                                    <FaExclamationTriangle className="h-4 w-4 text-red-500" />
                                    <AlertTitle className="text-sm">Extreme Crowd Detected</AlertTitle>
                                    <AlertDescription className="text-xs">Avoid Lalbaug area to prevent dehydration/trauma.</AlertDescription>
                                </Alert>
                            )}
                        </div>
                    </div>

                    {/* Disease Outbreak Predictions - 7 Day Forecast */}
                    {enhancedForecast && enhancedForecast.outbreakWarnings.length > 0 && (
                        <div className="space-y-3 border-t pt-4">
                            <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                <FaVirus className="text-red-500" />
                                Disease Outbreak Predictions (Next 7 Days)
                            </h4>
                            <div className="space-y-2">
                                {enhancedForecast.outbreakWarnings.map((warning, idx) => (
                                    <Alert 
                                        key={idx} 
                                        className={`${
                                            warning.urgency === 'High' ? 'bg-red-50 border-red-200' :
                                            warning.urgency === 'Medium' ? 'bg-orange-50 border-orange-200' :
                                            'bg-yellow-50 border-yellow-200'
                                        }`}
                                    >
                                        <FaVirus className={`h-4 w-4 ${
                                            warning.urgency === 'High' ? 'text-red-600' :
                                            warning.urgency === 'Medium' ? 'text-orange-600' :
                                            'text-yellow-600'
                                        }`} />
                                        <AlertTitle className="text-sm flex items-center justify-between">
                                            <span>{warning.disease}</span>
                                            <Badge variant={getUrgencyColor(warning.urgency)} className="text-xs">
                                                {warning.urgency} Risk
                                            </Badge>
                                        </AlertTitle>
                                        <AlertDescription className="text-xs space-y-1">
                                            <p>Local Risk: {warning.localRisk}% | Peak: {new Date(warning.peakDate).toLocaleDateString()}</p>
                                            <p className="font-medium">Symptoms: {warning.symptoms.join(', ')}</p>
                                            <p className="text-blue-700">Prevention: {warning.preventiveActions.join(', ')}</p>
                                        </AlertDescription>
                                    </Alert>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Environmental Risk Warnings */}
                    {enhancedForecast && enhancedForecast.environmentalRisks.length > 0 && (
                        <div className="space-y-3 border-t pt-4">
                            <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                <FaWind className="text-blue-500" />
                                Environmental Health Risks
                            </h4>
                            <div className="space-y-2">
                                {enhancedForecast.environmentalRisks.map((risk, idx) => (
                                    <Alert key={idx} className="bg-blue-50 border-blue-200">
                                        {risk.type === 'air_quality' ? <FaWind className="h-4 w-4 text-blue-600" /> :
                                         risk.type === 'weather' ? <FaCloudRain className="h-4 w-4 text-blue-600" /> :
                                         <FaExclamationTriangle className="h-4 w-4 text-blue-600" />}
                                        <AlertTitle className="text-sm">{risk.description}</AlertTitle>
                                        <AlertDescription className="text-xs space-y-1">
                                            <p>Risk Level: {risk.riskLevel}%</p>
                                            <p className="text-blue-700">Actions: {risk.recommendations.join(', ')}</p>
                                            <p className="text-gray-500">Valid until: {new Date(risk.validUntil).toLocaleDateString()}</p>
                                        </AlertDescription>
                                    </Alert>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Preventive Action Recommendations */}
                    {enhancedForecast && enhancedForecast.recommendations.length > 0 && (
                        <div className="space-y-2 border-t pt-4">
                            <h4 className="text-sm font-semibold text-gray-700">Recommended Actions</h4>
                            <ul className="text-xs space-y-1 list-disc list-inside text-gray-600">
                                {enhancedForecast.recommendations.map((rec, idx) => (
                                    <li key={idx}>{rec}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

export default React.memo(HealthForecastWidget);
