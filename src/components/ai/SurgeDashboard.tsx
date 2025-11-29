"use client";

import React, { useState, useEffect } from 'react';
import {
    SurgePredictor,
    getMockExternalFactors,
    ExternalFactors,
    SurgePrediction,
    Recommendation
} from '@/lib/ai/surge-predictor';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
    FaChartLine,
    FaExclamationTriangle,
    FaUserMd,
    FaBoxOpen,
    FaBullhorn,
    FaSync,
    FaUsers,
    FaTemperatureHigh,
    FaSmog
} from 'react-icons/fa';

export default function SurgeDashboard() {
    const [factors, setFactors] = useState<ExternalFactors | null>(null);
    const [prediction, setPrediction] = useState<SurgePrediction | null>(null);
    const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
    const [loading, setLoading] = useState(false);
    const [scenario, setScenario] = useState<'NORMAL' | 'GANESH_CHATURTHI' | 'SMOG_SPIKE'>('NORMAL');

    const fetchData = (selectedScenario: 'NORMAL' | 'GANESH_CHATURTHI' | 'SMOG_SPIKE' = scenario) => {
        setLoading(true);
        // Simulate API call delay
        setTimeout(() => {
            const newFactors = getMockExternalFactors(selectedScenario);

            // Generate mock symptoms based on scenario
            const mockSymptoms: any[] = [];
            if (selectedScenario === 'GANESH_CHATURTHI') {
                // Simulate heatstroke/dehydration symptoms
                for (let i = 0; i < 5; i++) mockSymptoms.push({ symptom: 'Fever', severity: 'MODERATE', timestamp: Date.now(), location: 'Lalbaug' });
                for (let i = 0; i < 15; i++) mockSymptoms.push({ symptom: 'Dizziness', severity: 'SEVERE', timestamp: Date.now(), location: 'Lalbaug' });
            } else if (selectedScenario === 'SMOG_SPIKE') {
                // Simulate respiratory symptoms
                for (let i = 0; i < 20; i++) mockSymptoms.push({ symptom: 'Breathing Difficulty', severity: 'SEVERE', timestamp: Date.now(), location: 'Andheri' });
            }

            const newPrediction = SurgePredictor.predict(newFactors, mockSymptoms);
            const newRecommendations = SurgePredictor.generateRecommendations(newPrediction);

            setFactors(newFactors);
            setPrediction(newPrediction);
            setRecommendations(newRecommendations);
            setLoading(false);
        }, 800);
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleScenarioChange = (newScenario: 'NORMAL' | 'GANESH_CHATURTHI' | 'SMOG_SPIKE') => {
        setScenario(newScenario);
        fetchData(newScenario);
    };

    if (!factors || !prediction) {
        return <div className="p-8 text-center">Loading AI Model...</div>;
    }

    const getRiskColor = (level: string) => {
        switch (level) {
            case 'CRITICAL': return 'bg-red-600';
            case 'HIGH': return 'bg-orange-500';
            case 'MEDIUM': return 'bg-yellow-500';
            default: return 'bg-green-500';
        }
    };

    return (
        <div className="space-y-6 p-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">AI Surge Manager</h2>
                    <p className="text-muted-foreground">Predictive analytics for hospital resource management.</p>
                </div>
                <div className="flex items-center gap-2">
                    <select
                        className="p-2 border rounded-md text-sm bg-white"
                        value={scenario}
                        onChange={(e) => handleScenarioChange(e.target.value as any)}
                        disabled={loading}
                    >
                        <option value="NORMAL">Scenario: Normal Day</option>
                        <option value="GANESH_CHATURTHI">Scenario: Ganesh Chaturthi (Crowd+Heat)</option>
                        <option value="SMOG_SPIKE">Scenario: Smog Spike (Pollution)</option>
                    </select>
                    <Button onClick={() => fetchData()} disabled={loading} size="sm">
                        <FaSync className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                </div>
            </div>

            {/* Top Stats Row */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card className="border-l-4 border-l-blue-500">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Predicted Patient Load</CardTitle>
                        <FaUsers className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">+{prediction.predictedPatientLoad}</div>
                        <p className="text-xs text-muted-foreground">Expected in next 24h</p>
                    </CardContent>
                </Card>

                <Card className={`border-l-4 ${prediction.riskLevel === 'CRITICAL' ? 'border-l-red-600' : 'border-l-green-500'}`}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Risk Level</CardTitle>
                        <FaExclamationTriangle className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold px-2 py-1 rounded inline-block text-white ${getRiskColor(prediction.riskLevel)}`}>
                            {prediction.riskLevel}
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                            Confidence: {(prediction.confidenceScore * 100).toFixed(0)}%
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Primary Surge Cause</CardTitle>
                        <FaChartLine className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-lg font-bold truncate" title={prediction.predictedSurgeType}>
                            {prediction.predictedSurgeType}
                        </div>
                        <p className="text-xs text-muted-foreground">Based on current factors</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">External Factors</CardTitle>
                        {factors.aqi > 150 ? <FaSmog className="h-4 w-4 text-red-500" /> : <FaTemperatureHigh className="h-4 w-4 text-orange-500" />}
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                            <div className="flex flex-col">
                                <span className="text-xs text-muted-foreground">AQI</span>
                                <span className="font-bold">{factors.aqi}</span>
                            </div>
                            <div className="flex flex-col">
                                <span className="text-xs text-muted-foreground">Temp</span>
                                <span className="font-bold">{factors.temperature}°C</span>
                            </div>
                            <div className="flex flex-col">
                                <span className="text-xs text-muted-foreground">Crowd</span>
                                <span className="font-bold">{factors.crowdDensity}</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Main Action Area */}
            <div className="grid gap-6 md:grid-cols-2">

                {/* Left Column: Recommendations */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <FaUserMd className="text-blue-600" />
                                Staffing Recommendations
                            </CardTitle>
                            <CardDescription>AI-optimized shift planning for the next 24 hours.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {recommendations.filter(r => r.category === 'STAFFING').map((rec, idx) => (
                                <Alert key={idx} className="bg-blue-50 border-blue-200">
                                    <AlertTitle className="text-blue-800 font-semibold flex justify-between">
                                        {rec.action}
                                        <Badge variant="outline" className="bg-white text-blue-600 border-blue-300">{rec.priority}</Badge>
                                    </AlertTitle>
                                </Alert>
                            ))}
                            {recommendations.filter(r => r.category === 'STAFFING').length === 0 && (
                                <p className="text-sm text-gray-500">No specific staffing changes needed.</p>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <FaBoxOpen className="text-purple-600" />
                                Supply Chain Alerts
                            </CardTitle>
                            <CardDescription>Predicted inventory shortages based on surge type.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {recommendations.filter(r => r.category === 'SUPPLY').map((rec, idx) => (
                                <Alert key={idx} className="bg-purple-50 border-purple-200">
                                    <AlertTitle className="text-purple-800 font-semibold flex justify-between">
                                        {rec.action}
                                        <Badge variant="outline" className="bg-white text-purple-600 border-purple-300">{rec.priority}</Badge>
                                    </AlertTitle>
                                </Alert>
                            ))}
                            {recommendations.filter(r => r.category === 'SUPPLY').length === 0 && (
                                <p className="text-sm text-gray-500">Inventory levels predicted to be sufficient.</p>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: Advisory & Reasoning */}
                <div className="space-y-6">
                    <Card className="border-2 border-orange-100">
                        <CardHeader className="bg-orange-50/50">
                            <CardTitle className="flex items-center gap-2 text-orange-800">
                                <FaBullhorn />
                                Community Broadcast
                            </CardTitle>
                            <CardDescription>Send automated alerts to patients in high-risk zones.</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-4">
                            {recommendations.filter(r => r.category === 'COMMUNITY').map((rec, idx) => (
                                <div key={idx} className="p-4 border rounded-lg bg-white shadow-sm">
                                    <div className="flex justify-between items-start mb-2">
                                        <Badge variant="destructive">HIGH PRIORITY</Badge>
                                        <span className="text-xs text-gray-500">Target: {rec.targetAudience}</span>
                                    </div>
                                    <p className="font-medium text-gray-800 mb-3">"{rec.action.replace('BROADCAST ALERT: ', '')}"</p>
                                    <Button className="w-full bg-orange-600 hover:bg-orange-700 text-white">
                                        Broadcast Now
                                    </Button>
                                </div>
                            ))}
                            {recommendations.filter(r => r.category === 'COMMUNITY').length === 0 && (
                                <div className="text-center p-6 text-gray-500 border-2 border-dashed rounded-lg">
                                    No active community alerts required.
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>AI Reasoning Engine</CardTitle>
                            <CardDescription>Logic behind the current predictions.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-2">
                                {prediction.reasoning.map((reason, idx) => (
                                    <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
                                        {reason}
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

