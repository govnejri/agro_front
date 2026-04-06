export type IndexName = "NDVI" | "EVI" | "NDWI" | "NDRE" | "SAVI";
export type ThemeMode = "light" | "dark";
export type CropType =
  | "wheat"
  | "barley"
  | "corn"
  | "sunflower"
  | "canola"
  | "cotton"
  | "rice"
  | "soybean"
  | "other";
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
  crop_type?: string | null;
  season_year?: number | null;
  planting_date?: string | null;
  expected_harvest_date?: string | null;
}

export interface PersistedFieldUpdateRequest {
  name?: string;
  geometry?: number[][][];
  center?: [number, number];
  crop_type?: string | null;
  season_year?: number | null;
  planting_date?: string | null;
  expected_harvest_date?: string | null;
}

export interface FieldCropMetadata {
  cropType?: CropType | "";
  customCropName?: string;
  variety?: string;
  seasonYear?: number | null;
  seasonLabel?: string;
}

export interface FieldPolygon {
  id: string;
  name: string;
  geometry: number[][][];
  center: [number, number];
  crop_type?: string | null;
  season_year?: number | null;
  planting_date?: string | null;
  expected_harvest_date?: string | null;
  area_ha?: number | null;
  createdAt: string;
  updatedAt?: string;
  user_id?: string;
  cropMetadata?: FieldCropMetadata | null;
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
  field_context?: Record<string, unknown> | null;
  ndvi_summary: Record<string, unknown>;
  zones: Record<string, unknown>[];
  weather_summary?: Record<string, unknown> | null;
  multi_indices?: Record<string, unknown> | null;
  comparison?: Record<string, unknown> | null;
  alerts: string[];
}

export interface AIFieldAnalysisContent {
  headline: string;
  executive_summary: string;
  confidence: "high" | "medium" | "low";
  confidence_reason: string;
  what_happened: string[];
  likely_causes: string[];
  next_actions: string[];
  watch_next: string[];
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
  metadata?: CalculationWindowMetadata | null;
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
  metadata?: CalculationWindowMetadata | null;
}

export interface DateWindowMetadata {
  start_date: string;
  end_date: string;
}

export interface CalculationWindowMetadata {
  requested_window: DateWindowMetadata;
  effective_window?: DateWindowMetadata | null;
  source_window?: DateWindowMetadata | null;
  image_count?: number | null;
  selection_strategy?: string | null;
  cloudiness_threshold?: number | null;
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

export interface TimeseriesSamplingMetadata {
  kind: "sampled_points";
  daily_series: boolean;
  requested_samples: number;
  returned_points: number;
  sampled_dates: string[];
}

export interface NDVITimeseriesMetadata {
  requested_window: DateWindowMetadata;
  effective_window?: DateWindowMetadata | null;
  sampling: TimeseriesSamplingMetadata;
}

export interface NDVITimeseriesResponse {
  data: NDVITimeseriesPoint[];
  metadata: NDVITimeseriesMetadata;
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
  metadata?: CalculationWindowMetadata | null;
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
  metadata?: CalculationWindowMetadata | null;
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
  metadata?: {
    baseline?: CalculationWindowMetadata | null;
    comparison?: CalculationWindowMetadata | null;
  } | null;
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

export interface WeatherMetadataSegment {
  source: string;
  requested_window?: DateWindowMetadata | null;
  effective_window?: DateWindowMetadata | null;
}

export interface WeatherMetadata {
  source?: string;
  timezone?: string | null;
  timezone_abbreviation?: string | null;
  utc_offset_seconds?: number | null;
  requested_window?: DateWindowMetadata | null;
  effective_window?: DateWindowMetadata | null;
  segments?: WeatherMetadataSegment[] | null;
  coverage_note?: string | null;
}

export interface WeatherResponse {
  data: {
    daily: OpenMeteoDaily;
  };
  metadata?: WeatherMetadata | null;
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
