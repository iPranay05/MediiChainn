"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RiskRegion, DiseaseRisk, MapFilter } from '@/types/risk-map';

interface RiskMapProps {
  patientLocation?: string;
  autoUpdate?: boolean;
  updateInterval?: number; // minutes
}

function RiskMap({ 
  patientLocation, 
  autoUpdate = true,
  updateInterval = 5 
}: RiskMapProps) {
  const [regions, setRegions] = useState<RiskRegion[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<RiskRegion | null>(null);
  const [filters, setFilters] = useState<MapFilter[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadRiskMapData();

    // Set up auto-update if enabled
    if (autoUpdate) {
      const interval = setInterval(() => {
        loadRiskMapData();
      }, updateInterval * 60 * 1000);

      return () => clearInterval(interval);
    }
  }, [autoUpdate, updateInterval]);

  const loadRiskMapData = async () => {
    try {
      const response = await fetch('/api/patient/risk-map');
      if (response.ok) {
        const data = await response.json();
        
        // Prepare all data first
        const newRegions = data.regions;
        const newLastUpdated = new Date(data.lastUpdated);
        
        // Initialize filters from unique disease types
        const uniqueDiseases = Array.from(
          new Set(newRegions.flatMap((r: RiskRegion) => r.diseases.map(d => d.diseaseType)))
        );
        const newFilters = uniqueDiseases.map(disease => ({ diseaseType: disease, enabled: true }));
        
        // Batch all state updates together
        setRegions(newRegions);
        setLastUpdated(newLastUpdated);
        setFilters(newFilters);
      }
    } catch (error) {
      console.error('Error loading risk map data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleFilter = (diseaseType: string) => {
    setFilters(filters.map(f => 
      f.diseaseType === diseaseType ? { ...f, enabled: !f.enabled } : f
    ));
  };

  const getFilteredRegions = (): RiskRegion[] => {
    if (filters.every(f => f.enabled)) return regions;
    
    const enabledDiseases = filters.filter(f => f.enabled).map(f => f.diseaseType);
    return regions.map(region => ({
      ...region,
      diseases: region.diseases.filter(d => enabledDiseases.includes(d.diseaseType))
    })).filter(region => region.diseases.length > 0);
  };

  const getRiskColor = (riskLevel: string): string => {
    switch (riskLevel) {
      case 'Critical': return 'bg-red-600';
      case 'High': return 'bg-orange-500';
      case 'Medium': return 'bg-yellow-400';
      case 'Low': return 'bg-green-400';
      default: return 'bg-gray-400';
    }
  };

  const getTrendIcon = (trend: string): string => {
    switch (trend) {
      case 'increasing': return '↗️';
      case 'decreasing': return '↘️';
      case 'stable': return '→';
      default: return '→';
    }
  };

  const getPrimaryDisease = (region: RiskRegion): DiseaseRisk | null => {
    if (region.diseases.length === 0) return null;
    return region.diseases.reduce((highest, current) => 
      current.riskPercentage > highest.riskPercentage ? current : highest
    );
  };

  const filteredRegions = getFilteredRegions();
  const criticalCount = regions.filter(r => r.riskLevel === 'Critical').length;
  const highCount = regions.filter(r => r.riskLevel === 'High').length;

  if (isLoading) {
    return (
      <Card className="h-[500px]">
        <CardContent className="flex items-center justify-center h-full">
          <div className="text-gray-500">Loading Disease Risk Map...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with Filters */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                <span>Disease Risk Map</span>
                {(criticalCount > 0 || highCount > 0) && (
                  <Badge variant="destructive">
                    {criticalCount + highCount} High Risk Areas
                  </Badge>
                )}
              </CardTitle>
              <p className="text-sm text-gray-500 mt-1">
                Last updated: {lastUpdated.toLocaleTimeString()}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={loadRiskMapData}>
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Disease Filters */}
          <div className="mb-4">
            <p className="text-sm font-medium text-gray-700 mb-2">Filter by Disease:</p>
            <div className="flex flex-wrap gap-2">
              {filters.map(filter => (
                <Button
                  key={filter.diseaseType}
                  variant={filter.enabled ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => toggleFilter(filter.diseaseType)}
                >
                  {filter.diseaseType}
                </Button>
              ))}
            </div>
          </div>

          {/* Map */}
          <div className="relative w-full h-96 bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
            {/* Abstract Map Background */}
            <div className="absolute inset-0 opacity-10 bg-[url('https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Mumbai_City_districts_map.svg/1200px-Mumbai_City_districts_map.svg.png')] bg-cover bg-center" />

            {/* Region Markers */}
            {filteredRegions.map((region) => {
              const primaryDisease = getPrimaryDisease(region);
              return (
                <div
                  key={region.id}
                  className="absolute flex flex-col items-center transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group transition-all"
                  style={{ top: region.mapPosition.top, left: region.mapPosition.left }}
                  onClick={() => setSelectedRegion(region)}
                >
                  <div className={`w-6 h-6 rounded-full border-2 border-white shadow-lg ${getRiskColor(region.riskLevel)} ${
                    region.riskLevel === 'Critical' || region.riskLevel === 'High' ? 'animate-pulse' : ''
                  }`} />

                  {/* Quick Tooltip */}
                  <div className="absolute bottom-full mb-2 hidden group-hover:block bg-black text-white text-xs rounded px-2 py-1 whitespace-nowrap z-10">
                    <p className="font-bold">{region.name}</p>
                    <p>{region.riskLevel} Risk</p>
                    {primaryDisease && <p>{primaryDisease.diseaseType}</p>}
                  </div>
                </div>
              );
            })}

            {/* Legend */}
            <div className="absolute bottom-2 right-2 bg-white/90 p-3 rounded-lg text-xs shadow-lg">
              <p className="font-semibold mb-2">Risk Levels</p>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-600" />
                  <span>Critical</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-orange-500" />
                  <span>High</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-yellow-400" />
                  <span>Medium</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-400" />
                  <span>Low</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Risk Detail Panel */}
      {selectedRegion && (
        <Card className="border-2 border-blue-500">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="flex items-center gap-2">
                  {selectedRegion.name}
                  <Badge className={getRiskColor(selectedRegion.riskLevel)}>
                    {selectedRegion.riskLevel} Risk
                  </Badge>
                </CardTitle>
                <p className="text-sm text-gray-500 mt-1">
                  Population: {selectedRegion.population.toLocaleString()}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setSelectedRegion(null)}>
                ✕
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Primary Disease */}
              {getPrimaryDisease(selectedRegion) && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <h4 className="font-semibold text-red-900 mb-2">
                    Highest Risk: {getPrimaryDisease(selectedRegion)!.diseaseType}
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-gray-600">Risk Level:</span>
                      <span className="ml-2 font-semibold">{getPrimaryDisease(selectedRegion)!.riskPercentage}%</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Trend:</span>
                      <span className="ml-2">{getTrendIcon(getPrimaryDisease(selectedRegion)!.trendDirection)} {getPrimaryDisease(selectedRegion)!.trendDirection}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Predicted Cases:</span>
                      <span className="ml-2 font-semibold">{getPrimaryDisease(selectedRegion)!.predictedCases}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Confidence:</span>
                      <span className="ml-2">{getPrimaryDisease(selectedRegion)!.confidence}%</span>
                    </div>
                  </div>
                </div>
              )}

              {/* All Diseases */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">All Disease Risks in This Area</h4>
                <div className="space-y-2">
                  {selectedRegion.diseases.map((disease, index) => (
                    <div key={index} className="p-3 bg-gray-50 rounded-lg border">
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-medium">{disease.diseaseType}</span>
                        <span className="text-sm text-gray-600">
                          {getTrendIcon(disease.trendDirection)} {disease.trendDirection}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                        <div
                          className={`h-2 rounded-full ${
                            disease.riskPercentage > 70 ? 'bg-red-500' :
                            disease.riskPercentage > 50 ? 'bg-orange-500' :
                            disease.riskPercentage > 30 ? 'bg-yellow-500' : 'bg-green-500'
                          }`}
                          style={{ width: `${disease.riskPercentage}%` }}
                        />
                      </div>
                      <div className="text-xs text-gray-600">
                        Risk: {disease.riskPercentage}% • {disease.predictedCases} predicted cases
                      </div>
                      {disease.contributingFactors.length > 0 && (
                        <div className="mt-2 text-xs text-gray-500">
                          <span className="font-medium">Factors:</span> {disease.contributingFactors.join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default React.memo(RiskMap);
