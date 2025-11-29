# Architecture Flow: Enhanced Health Guardian & Symptom Correlation

## Component Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Patient Dashboard                            │
└─────────────────────────────────────────────────────────────────┘
                            │
                ┌───────────┴───────────┐
                │                       │
                ▼                       ▼
┌───────────────────────────┐  ┌──────────────────────────┐
│  HealthForecastWidget     │  │   SymptomLogger          │
│  (Enhanced)               │  │   (Enhanced)             │
├───────────────────────────┤  ├──────────────────────────┤
│ - Outbreak Predictions    │  │ - Symptom Selection      │
│ - Environmental Risks     │  │ - Correlation Display    │
│ - Personalized Alerts     │  │ - Match Results          │
│ - Preventive Actions      │  │ - XP Rewards             │
└───────────────────────────┘  └──────────────────────────┘
                │                       │
                │ POST                  │ POST
                ▼                       ▼
┌───────────────────────────┐  ┌──────────────────────────┐
│ /api/patient/             │  │ /api/patient/            │
│ health-forecast           │  │ log-symptom              │
├───────────────────────────┤  ├──────────────────────────┤
│ Task 15.4                 │  │ Task 16.5                │
│                           │  │                          │
│ • Fetch outbreak data     │  │ • Log symptom            │
│ • Get environmental data  │  │ • Match with outbreaks   │
│ • Personalize by history  │  │ • Calculate XP bonus     │
│ • Highlight local spikes  │  │ • Aggregate data         │
│ • Generate recommendations│  │ • Return correlation     │
└───────────────────────────┘  └──────────────────────────┘
                │                       │
                └───────────┬───────────┘
                            ▼
                ┌───────────────────────┐
                │  Data Sources         │
                ├───────────────────────┤
                │ • Mock Outbreak Data  │
                │ • Environmental APIs  │
                │ • Symptom Aggregation │
                │ • Medical History     │
                └───────────────────────┘
```

## Data Flow: Enhanced Health Forecast

```
Patient Opens Dashboard
        │
        ▼
HealthForecastWidget Loads
        │
        ├─► Sends: { patientId, location, medicalHistory }
        │
        ▼
API: /api/patient/health-forecast
        │
        ├─► Task 15.2: Detect Local Spikes
        │   └─► Boost risk for local diseases
        │       Sort by urgency + risk
        │
        ├─► Task 15.3: Personalize by History
        │   └─► Check medical conditions
        │       Generate susceptibility predictions
        │
        ├─► Fetch Environmental Data
        │   └─► AQI, Weather, Seasonal factors
        │
        ├─► Generate Recommendations
        │   └─► Based on all risk factors
        │
        ▼
Returns: EnhancedHealthForecast
        │
        ├─► outbreakWarnings[]
        ├─► environmentalRisks[]
        ├─► personalizedPredictions[]
        └─► recommendations[]
        │
        ▼
Display in Widget (Task 15.1)
        │
        ├─► 7-Day Outbreak Forecast
        ├─► Environmental Warnings
        ├─► Personalized Alerts
        └─► Preventive Actions
```

## Data Flow: Symptom Correlation

```
Patient Logs Symptom
        │
        ▼
SymptomLogger Component
        │
        ├─► User selects symptom
        ├─► Clicks "Log & Check Risk"
        │
        ▼
API: /api/patient/log-symptom
        │
        ├─► Task 16.2: Match with Outbreaks
        │   └─► Use symptom-disease mapping
        │       Calculate match percentages
        │       Filter matches > 50%
        │
        ├─► Task 16.3: Aggregate Data
        │   └─► Store by location
        │       Track recent reports
        │       Clean old data (7 days)
        │
        ├─► Task 16.4: Calculate XP Bonus
        │   └─► Base: 50 XP
        │       Early detection: +30 XP
        │       High-risk area: +20 XP
        │
        ├─► Generate Recommendations
        │   └─► Based on urgency level
        │       Immediate actions for High
        │       Monitoring for Medium/Low
        │
        ▼
Returns: SymptomCorrelation
        │
        ├─► loggedSymptoms[]
        ├─► matchedOutbreaks[]
        ├─► recommendedActions[]
        └─► contributionScore
        │
        ▼
Display Results (Task 16.1)
        │
        ├─► Success Message + XP
        ├─► Outbreak Matches
        │   └─► Disease name
        │       Match percentage
        │       Local incidence
        │       Urgency level
        │
        └─► Recommended Actions
            └─► Test/Consult/Monitor/Isolate
                Timeframe
                Urgency indicator
```

## Property-Based Testing Coverage

### Task 15.5: Health Forecast Tests
```
Property 29: Forecast Completeness
├─► Test 1: All required elements present
│   └─► 100 iterations with random patient data
│       Validates: outbreaks, risks, recommendations
│
├─► Test 2: Outbreak sorting by urgency
│   └─► Verifies High > Medium > Low
│       Within same urgency: higher risk first
│
└─► Test 3: Personalization based on history
    └─► Checks medical history triggers predictions
        Validates risk scores and actions
```

### Task 16.6 & 16.7: Symptom Correlation Tests
```
Property 31: Correlation Check
├─► Test 1: Correlation occurs for all symptoms
│   └─► 100 iterations with random symptoms
│       Validates: logging, matching, scoring
│
└─► Test 2: Contribution score calculation
    └─► Verifies base XP + bonuses
        Checks reasonable bounds

Property 32: Match Alerting
├─► Test 1: Alerts when symptoms match
│   └─► Validates match fields complete
│       Checks urgency levels valid
│       Verifies recommendations present
│
├─► Test 2: High urgency immediate actions
│   └─► Checks High urgency → High priority actions
│       Validates immediate timeframes
│
└─► Test 3: Match percentage sorting
    └─► Verifies descending order
        Checks only significant matches (>50%)
```

## Key Implementation Decisions

### 1. Location-Based Prioritization (Task 15.2)
- Boosts local risk by +15% for diseases in patient's area
- Sorts by urgency first, then risk level
- Ensures local spikes appear prominently

### 2. Medical History Analysis (Task 15.3)
- Maps conditions to susceptible diseases:
  - Asthma/Respiratory → Respiratory Infections
  - Diabetes/Immunocompromised → Dengue, Flu
- Generates personalized risk scores (80-85%)
- Provides condition-specific preventive actions

### 3. Symptom Matching Algorithm (Task 16.2)
- Weight-based matching (0.5-0.9 per symptom)
- Considers disease symptom lists
- Only shows matches > 50% confidence
- Generates urgency-appropriate recommendations

### 4. XP Bonus System (Task 16.4)
- Base: 50 XP for all symptom logs
- Early detection bonus: +30 XP (first 5 reports)
- High-risk area bonus: +20 XP
- Maximum: 100 XP per log
- Incentivizes early and valuable reporting

### 5. Data Aggregation (Task 16.3)
- In-memory storage for MVP
- Geographic grouping by city
- 7-day rolling window
- Feeds into outbreak detection
- Ready for database migration

## Testing Strategy

All implementations follow property-based testing principles:
- **Universal quantification**: Tests apply to ALL valid inputs
- **Random generation**: 100 iterations with varied data
- **Invariant checking**: Verifies properties always hold
- **Edge case coverage**: Automatic through random generation
- **Regression prevention**: Properties document expected behavior

## Performance Considerations

1. **Caching**: Environmental data cached (1 hour TTL)
2. **Aggregation**: In-memory for fast access
3. **Sorting**: Efficient comparison-based sorting
4. **Filtering**: Early filtering of low-confidence matches
5. **API Design**: Single request for complete data

## Security & Privacy

1. **Patient Data**: Only necessary fields transmitted
2. **Aggregation**: Anonymous symptom data
3. **Location**: City-level granularity (not precise coordinates)
4. **Medical History**: Optional, user-controlled
5. **API Validation**: Input sanitization and validation
