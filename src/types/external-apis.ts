// External API Response Types

export interface WeatherData {
  location: string;
  date: Date;
  temperature: number;
  humidity: number;
  rainfall: number;
  windSpeed: number;
  pressure: number;
  description: string;
}

export interface AQIData {
  location: string;
  timestamp: Date;
  aqi: number;
  pm25?: number;
  pm10?: number;
  co?: number;
  no2?: number;
  so2?: number;
  o3?: number;
  category: 'Good' | 'Moderate' | 'Unhealthy for Sensitive Groups' | 'Unhealthy' | 'Very Unhealthy' | 'Hazardous';
}

export interface SocialSignal {
  keyword: string;
  region: string;
  platform: string;
  volume: number;
  sentiment?: number;
  timestamp: Date;
  relatedTerms?: string[];
}

export interface AdmissionData {
  hospitalId: string;
  date: Date;
  department: string;
  admissions: number;
  discharges: number;
  occupancy: number;
  averageStay: number;
}

// OpenWeatherMap API Response
export interface OpenWeatherResponse {
  coord: {
    lon: number;
    lat: number;
  };
  weather: Array<{
    id: number;
    main: string;
    description: string;
    icon: string;
  }>;
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    pressure: number;
    humidity: number;
  };
  wind: {
    speed: number;
    deg: number;
  };
  rain?: {
    '1h': number;
  };
  dt: number;
  name: string;
}

// AirVisual API Response
export interface AirVisualResponse {
  status: string;
  data: {
    city: string;
    state: string;
    country: string;
    location: {
      type: string;
      coordinates: [number, number];
    };
    current: {
      pollution: {
        ts: string;
        aqius: number;
        mainus: string;
        aqicn: number;
        maincn: string;
      };
      weather: {
        ts: string;
        tp: number;
        pr: number;
        hu: number;
        ws: number;
        wd: number;
        ic: string;
      };
    };
  };
}

// Twilio API Types
export interface TwilioMessageRequest {
  to: string;
  from: string;
  body: string;
}

export interface TwilioMessageResponse {
  sid: string;
  status: string;
  errorCode?: string;
  errorMessage?: string;
}