export type IndexName = "NDVI" | "EVI" | "NDWI" | "NDRE" | "SAVI";
export type ThemeMode = "light" | "dark";
export type AppView =
  | "setup"
  | "library"
  | "map"
  | "dashboard"
  | "account"
  | "admin";

export interface User {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  is_primary_admin?: boolean;
  created_at: string;
  updated_at: string;
  last_login_at?: string | null;
}

export interface AuthRegisterRequest {
  email: string;
  password: string;
  name: string;
}

export interface AuthLoginRequest {
  email: string;
  password: string;
}

export interface AuthSessionResponse {
  token: string;
  expires_at: string;
  user: User;
}

export interface PersistedFieldRequest {
  name: string;
  geometry: number[][][];
  center: [number, number];
}

export interface PersistedFieldUpdateRequest {
  name?: string;
  geometry?: number[][][];
  center?: [number, number];
}

export interface FieldPolygon {
  id: string;
  name: string;
  geometry: number[][][];
  center: [number, number];
  createdAt: string;
  updatedAt?: string;
  user_id?: string;
}

export interface FieldListResponse {
  items: FieldPolygon[];
}

export interface AdminUser extends User {
  field_count: number;
  analysis_count: number;
}

export interface AdminField extends FieldPolygon {
  owner_email: string;
  owner_name: string;
}

export interface AdminOverviewResponse {
  total_users: number;
  total_fields: number;
  total_analyses: number;
  users: AdminUser[];
  fields: AdminField[];
  analyses: AnalysisRecord[];
}

export interface AdminCreateRequest {
  email: string;
  password: string;
  name: string;
}

export interface AnalysisRecord {
  id: string;
  model: string;
  language: "ru" | "kk" | "en";
  created_at: string;
  field_id?: string | null;
  field_name?: string | null;
  executive_summary?: string | null;
  owner_email?: string | null;
  owner_name?: string | null;
}

export interface AnalysisListResponse {
  items: AnalysisRecord[];
}

export interface AIFieldAnalysisRequest {
  field_id?: string;
  field_name: string;
  language: "ru" | "kk" | "en";
  date_window: string;
  ndvi_summary: Record<string, unknown>;
  zones: Record<string, unknown>[];
  weather_summary?: Record<string, unknown> | null;
  multi_indices?: Record<string, unknown> | null;
  comparison?: Record<string, unknown> | null;
  alerts: string[];
}

export interface AIFieldAnalysisContent {
  executive_summary: string;
  priorities: string[];
  risks: string[];
  opportunities: string[];
  inspection_points: string[];
  narrative: string;
}

export interface AIFieldAnalysisResponse {
  model: string;
  provider: string;
  analysis: AIFieldAnalysisContent;
  usage?: Record<string, unknown> | null;
}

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

export interface NDVITimeseriesRequest {
  geometry: number[][][];
  start_date: string;
  end_date: string;
  samples?: number;
}

export interface NDVITimeseriesPoint extends NDVIStatsResponse {
  date: string;
}

export interface NDVITimeseriesResponse {
  data: NDVITimeseriesPoint[];
}

export interface MultiIndexRequest {
  geometry: number[][][];
  start_date: string;
  end_date: string;
  indices?: IndexName[];
}

export interface MultiIndexStats extends NDVIStatsResponse {
  index_name: IndexName;
}

export interface MultiIndexResponse {
  indices: Record<IndexName, MultiIndexStats>;
}

export interface ZoneStat {
  zone: number;
  label: string;
  min: number | null;
  max: number | null;
  color: string;
  area_m2: number;
  area_ha: number;
  percentage: number;
}

export interface ZonesRequest {
  geometry: number[][][];
  start_date: string;
  end_date: string;
  index_name?: IndexName;
}

export interface ZonesResponse {
  index_name: IndexName;
  tile_url: string;
  total_area_m2: number;
  total_area_ha: number;
  zones: ZoneStat[];
}

export interface ComparisonRequest {
  geometry: number[][][];
  baseline_start_date: string;
  baseline_end_date: string;
  comparison_start_date: string;
  comparison_end_date: string;
  index_name?: IndexName;
}

export interface ComparisonResponse {
  index_name: IndexName;
  baseline_mean: number;
  comparison_mean: number;
  delta_mean: number;
  delta_min: number | null;
  delta_max: number | null;
  delta_std: number | null;
  change_percent: number | null;
  classification: "improving" | "declining" | "stable";
  tile_url: string;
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

export interface OpenMeteoDaily {
  time: string[];
  weathercode: (number | null)[];
  temperature_2m_max: (number | null)[];
  temperature_2m_min: (number | null)[];
  precipitation_sum: (number | null)[];
  windspeed_10m_max: (number | null)[];
}

export interface WeatherResponse {
  data: {
    daily: OpenMeteoDaily;
  };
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
