export interface NDVIRequest {
  geometry: number[][][];
  start_date: string;
  end_date: string;
}

export interface NDVIResponse {
  tile_url: string;
}

export interface NDVIStatsRequest {
  geometry: number[][][];
  start_date: string;
  end_date: string;
}

export interface NDVIStatsResponse {
  mean: number | null;
  min: number | null;
  max: number | null;
  std: number | null;
}

export interface WeatherForecastRequest {
  lat: number;
  lon: number;
  forecast_days?: number;
}

export interface WeatherDataRequest {
  lat: number;
  lon: number;
  start_date: string;
  end_date: string;
}

// Open-Meteo Weather Data Structures
export interface OpenMeteoDaily {
  time: string[];
  weathercode: (number | null)[];
  temperature_2m_max: (number | null)[];
  temperature_2m_min: (number | null)[];
  precipitation_sum: (number | null)[];
  windspeed_10m_max: (number | null)[];
}

// Unified Weather Response (only Open-Meteo format now)
export interface WeatherResponse {
  data: {
    daily: OpenMeteoDaily;
  };
}

export interface FieldPolygon {
  id: string;
  name: string;
  geometry: number[][][];
  center: [number, number];
  createdAt: string;
}

export interface ApiError {
  message: string;
  status: number;
  detail?: string;
}

export interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset: number;
}