import { SurgePredictor, ExternalFactors } from '../src/lib/ai/surge-predictor';

const testCases: { name: string; input: ExternalFactors; expectedRisk: string }[] = [
    {
        name: 'High Pollution',
        input: {
            aqi: 350,
            temperature: 30,
            humidity: 60,
            crowdDensity: 'MEDIUM',
            isFestivalSeason: false,
            activeEpidemics: [],
            rainfall: 0,
        },
        expectedRisk: 'CRITICAL',
    },
    {
        name: 'Festival Season',
        input: {
            aqi: 100,
            temperature: 25,
            humidity: 50,
            crowdDensity: 'EXTREME',
            isFestivalSeason: true,
            activeEpidemics: [],
            rainfall: 0,
        },
        expectedRisk: 'MEDIUM',
    },
    {
        name: 'Epidemic',
        input: {
            aqi: 50,
            temperature: 25,
            humidity: 50,
            crowdDensity: 'MEDIUM',
            isFestivalSeason: false,
            activeEpidemics: ['Flu'],
            rainfall: 0,
        },
        expectedRisk: 'HIGH',
    },
    {
        name: 'Normal Day',
        input: {
            aqi: 50,
            temperature: 25,
            humidity: 50,
            crowdDensity: 'LOW',
            isFestivalSeason: false,
            activeEpidemics: [],
            rainfall: 0,
        },
        expectedRisk: 'LOW',
    },
];

console.log('Running SurgePredictor Tests...\n');

testCases.forEach((test) => {
    const prediction = SurgePredictor.predict(test.input);
    const passed = prediction.riskLevel === test.expectedRisk;
    console.log(`Test: ${test.name}`);
    console.log(`  Input: AQI=${test.input.aqi}, Festival=${test.input.isFestivalSeason}, Epidemics=${test.input.activeEpidemics}`);
    console.log(`  Expected Risk: ${test.expectedRisk}`);
    console.log(`  Actual Risk: ${prediction.riskLevel}`);
    console.log(`  Result: ${passed ? 'PASS' : 'FAIL'}`);

    const recommendations = SurgePredictor.generateRecommendations(prediction);
    console.log(`  Recommendations: ${recommendations.length} generated.`);
    console.log('-----------------------------------');
});
