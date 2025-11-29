"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { FaTemperatureHigh, FaHeadSideCough, FaLungs, FaCheckCircle, FaExclamationTriangle, FaVirus } from 'react-icons/fa';
import { SymptomCorrelation, OutbreakMatch } from '@/types/patient';

interface SymptomLoggerProps {
    onLog: (symptom: string, severity: string) => void;
    xp: number;
    patientId?: string;
    location?: { latitude: number; longitude: number; city: string };
}

function SymptomLogger({ onLog, xp, patientId, location }: SymptomLoggerProps) {
    const [selectedSymptom, setSelectedSymptom] = useState<string | null>(null);
    const [logged, setLogged] = useState(false);
    const [correlation, setCorrelation] = useState<SymptomCorrelation | null>(null);
    const [loading, setLoading] = useState(false);

    const symptoms = [
        { id: 'Fever', icon: FaTemperatureHigh, label: 'Fever', color: 'text-red-500' },
        { id: 'Cough', icon: FaHeadSideCough, label: 'Cough', color: 'text-orange-500' },
        { id: 'Breathing', icon: FaLungs, label: 'Breathing', color: 'text-blue-500' },
    ];

    const handleLog = async () => {
        if (selectedSymptom) {
            setLoading(true);
            
            try {
                // Task 16.1 & 16.5: Log symptom and check for outbreak correlation
                const response = await fetch('/api/patient/log-symptom', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        patientId,
                        symptom: selectedSymptom,
                        severity: 'MODERATE',
                        location: location || { city: 'Mumbai', latitude: 19.0760, longitude: 72.8777 }
                    })
                });

                if (response.ok) {
                    const correlationData: SymptomCorrelation = await response.json();
                    setCorrelation(correlationData);
                    onLog(selectedSymptom, 'MODERATE');
                }
            } catch (error) {
                console.error('Failed to log symptom:', error);
                // Fallback to basic logging
                onLog(selectedSymptom, 'MODERATE');
            }
            
            setLogged(true);
            setLoading(false);
            
            // Reset after showing results
            setTimeout(() => {
                setLogged(false);
                setSelectedSymptom(null);
                setCorrelation(null);
            }, 8000);
        }
    };

    if (logged && correlation) {
        const hasMatches = correlation.matchedOutbreaks.length > 0;
        const highUrgencyMatch = correlation.matchedOutbreaks.find(m => m.urgency === 'High');
        const xpBonus = correlation.contributionScore;

        return (
            <Card className={hasMatches ? "bg-orange-50 border-orange-200" : "bg-green-50 border-green-200"}>
                <CardContent className="flex flex-col p-6 space-y-4">
                    <div className="flex flex-col items-center text-center">
                        <FaCheckCircle className="h-12 w-12 text-green-500 mb-2" />
                        <h3 className="text-lg font-bold text-green-700">Symptom Logged!</h3>
                        <p className="text-green-600">+{xpBonus} XP Earned</p>
                        <Badge variant="outline" className="mt-2 bg-white text-green-700 border-green-300">
                            Total XP: {xp + xpBonus}
                        </Badge>
                    </div>

                    {/* Task 16.1: Display outbreak correlation results */}
                    {hasMatches && (
                        <div className="space-y-3 border-t pt-4">
                            <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                <FaVirus className="text-orange-500" />
                                Outbreak Correlation Detected
                            </h4>
                            
                            {correlation.matchedOutbreaks.map((match, idx) => (
                                <Alert 
                                    key={idx}
                                    className={`${
                                        match.urgency === 'High' ? 'bg-red-50 border-red-300' :
                                        match.urgency === 'Medium' ? 'bg-orange-50 border-orange-300' :
                                        'bg-yellow-50 border-yellow-300'
                                    }`}
                                >
                                    <FaExclamationTriangle className={`h-4 w-4 ${
                                        match.urgency === 'High' ? 'text-red-600' :
                                        match.urgency === 'Medium' ? 'text-orange-600' :
                                        'text-yellow-600'
                                    }`} />
                                    <AlertTitle className="text-sm font-semibold">
                                        {match.disease} - {match.matchPercentage}% Match
                                    </AlertTitle>
                                    <AlertDescription className="text-xs space-y-1">
                                        <p>Local Incidence: {match.localIncidence} cases</p>
                                        <p className="font-medium text-blue-700">{match.recommendation}</p>
                                        {match.urgency === 'High' && (
                                            <Badge variant="destructive" className="mt-1">
                                                URGENT: Seek medical attention
                                            </Badge>
                                        )}
                                    </AlertDescription>
                                </Alert>
                            ))}

                            {/* Recommended Actions */}
                            {correlation.recommendedActions.length > 0 && (
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                                    <h5 className="text-xs font-semibold text-blue-800 mb-2">Recommended Actions:</h5>
                                    <ul className="text-xs space-y-1 text-blue-700">
                                        {correlation.recommendedActions.map((action, idx) => (
                                            <li key={idx} className="flex items-start gap-2">
                                                <span className="font-medium">{action.type.toUpperCase()}:</span>
                                                <span>{action.description} ({action.timeframe})</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}

                    {!hasMatches && (
                        <p className="text-sm text-center text-gray-600">
                            No outbreak correlation detected. Continue monitoring your symptoms.
                        </p>
                    )}
                </CardContent>
            </Card>
        );
    }

    if (logged && !correlation) {
        return (
            <Card className="bg-green-50 border-green-200">
                <CardContent className="flex flex-col items-center justify-center p-6 text-center">
                    <FaCheckCircle className="h-12 w-12 text-green-500 mb-2" />
                    <h3 className="text-lg font-bold text-green-700">Symptom Logged!</h3>
                    <p className="text-green-600">+50 XP Earned</p>
                    <Badge variant="outline" className="mt-2 bg-white text-green-700 border-green-300">
                        Total XP: {xp + 50}
                    </Badge>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-lg flex justify-between items-center">
                    <span>Log Symptoms</span>
                    <Badge variant="secondary" className="text-xs">Earn XP</Badge>
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                    {symptoms.map((s) => (
                        <button
                            key={s.id}
                            onClick={() => setSelectedSymptom(s.id)}
                            className={`flex flex-col items-center p-3 rounded-lg border transition-all ${selectedSymptom === s.id
                                    ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                                    : 'hover:bg-gray-50 border-gray-200'
                                }`}
                        >
                            <s.icon className={`h-6 w-6 mb-2 ${s.color}`} />
                            <span className="text-xs font-medium">{s.label}</span>
                        </button>
                    ))}
                </div>

                <Button
                    className="w-full"
                    disabled={!selectedSymptom || loading}
                    onClick={handleLog}
                >
                    {loading ? 'Checking...' : 'Log & Check Risk'}
                </Button>
            </CardContent>
        </Card>
    );
}

export default React.memo(SymptomLogger);
