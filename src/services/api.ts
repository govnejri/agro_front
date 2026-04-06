import {
  AdminOverviewResponse,
  AdminCreateRequest,
  AnalysisListResponse,
  AIFieldAnalysisRequest,
  AIFieldAnalysisResponse,
  ApiError,
  AuthLoginRequest,
  AuthRegisterRequest,
  AuthSessionResponse,
  ComparisonRequest,
  ComparisonResponse,
  FieldListResponse,
  NDVIRequest,
  NDVIResponse,
  NDVIStatsRequest,
  NDVIStatsResponse,
  NDVITimeseriesRequest,
  NDVITimeseriesResponse,
  PersistedFieldRequest,
  PersistedFieldUpdateRequest,
  RateLimitInfo,
  User,
  WeatherDataRequest,
  WeatherForecastRequest,
  WeatherResponse,
  ZonesRequest,
  ZonesResponse,
  MultiIndexRequest,
  MultiIndexResponse,
} from "../types/api";
import { addDays, formatDate, getDaysDifference, parseDate } from "../utils/date";
import {
  filterWeatherResponseByDateWindow,
  mergeWeatherResponses,
} from "../types/weather";

const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

class ApiService {
  private rateLimitInfo: RateLimitInfo | null = null;
  private authToken: string | null = null;

  setAuthToken(token: string | null) {
    this.authToken = token;
  }

  private async request<T>(
    endpoint: string,
    options: {
      method?: "GET" | "POST" | "PATCH" | "DELETE";
      data?: unknown;
      authenticated?: boolean;
      signal?: AbortSignal;
    } = {}
  ): Promise<T> {
    const { method = "POST", data, authenticated = false, signal } = options;

    try {
      const headers: Record<string, string> = {};
      if (data !== undefined) {
        headers["Content-Type"] = "application/json";
      }
      if (authenticated && this.authToken) {
        headers.Authorization = `Bearer ${this.authToken}`;
      }

      const response = await fetch(`${BASE_URL}${endpoint}`, {
        method,
        headers,
        body: data !== undefined ? JSON.stringify(data) : undefined,
        signal,
      });

      this.updateRateLimitInfo(response);

      if (!response.ok) {
        let errorMessage = `API Error: ${response.status} ${response.statusText}`;

        try {
          const errorData = await response.json();
          if (errorData.detail) {
            errorMessage = errorData.detail;
          }
        } catch {
          // Ignore malformed error payloads and use the default message.
        }

        throw {
          message: errorMessage,
          status: response.status,
        } satisfies ApiError;
      }

      if (response.status === 204) {
        return undefined as T;
      }

      return (await response.json()) as T;
    } catch (error: unknown) {
      if (error instanceof Error) {
        throw {
          message: error.message,
          status: 0,
        } satisfies ApiError;
      }
      throw error;
    }
  }

  private updateRateLimitInfo(response: Response) {
    const limit = response.headers.get("X-RateLimit-Limit");
    const remaining = response.headers.get("X-RateLimit-Remaining");
    const reset = response.headers.get("X-RateLimit-Reset");

    if (limit && remaining && reset) {
      this.rateLimitInfo = {
        limit: parseInt(limit, 10),
        remaining: parseInt(remaining, 10),
        reset: parseInt(reset, 10),
      };
    }
  }

  async register(request: AuthRegisterRequest): Promise<User> {
    return this.request<User>("/api/auth/register", { data: request });
  }

  async login(request: AuthLoginRequest): Promise<AuthSessionResponse> {
    return this.request<AuthSessionResponse>("/api/auth/login", { data: request });
  }

  async me(): Promise<User> {
    return this.request<User>("/api/auth/me", {
      method: "GET",
      authenticated: true,
    });
  }

  async logout(): Promise<void> {
    await this.request("/api/auth/logout", {
      authenticated: true,
    });
  }

  async getFields(): Promise<FieldListResponse> {
    return this.request<FieldListResponse>("/api/fields", {
      method: "GET",
      authenticated: true,
    });
  }

  async createField(request: PersistedFieldRequest) {
    return this.request("/api/fields", {
      data: request,
      authenticated: true,
    });
  }

  async updateField(fieldId: string, request: PersistedFieldUpdateRequest) {
    return this.request(`/api/fields/${fieldId}`, {
      method: "PATCH",
      data: request,
      authenticated: true,
    });
  }

  async deleteField(fieldId: string): Promise<void> {
    await this.request(`/api/fields/${fieldId}`, {
      method: "DELETE",
      authenticated: true,
    });
  }

  async getAdminOverview(): Promise<AdminOverviewResponse> {
    return this.request<AdminOverviewResponse>("/api/admin/overview", {
      method: "GET",
      authenticated: true,
    });
  }

  async createAdminUser(request: AdminCreateRequest): Promise<User> {
    return this.request<User>("/api/admin/admin-users", {
      data: request,
      authenticated: true,
    });
  }

  async getFieldAIAnalysis(
    request: AIFieldAnalysisRequest
  ): Promise<AIFieldAnalysisResponse> {
    return this.request<AIFieldAnalysisResponse>("/api/ai/field-analysis", {
      data: request,
      authenticated: true,
    });
  }

  async getAnalyses(): Promise<AnalysisListResponse> {
    return this.request<AnalysisListResponse>("/api/analyses", {
      method: "GET",
      authenticated: true,
    });
  }

  async getNDVITiles(
    request: NDVIRequest,
    options?: { signal?: AbortSignal }
  ): Promise<NDVIResponse> {
    return this.request<NDVIResponse>("/api/ndvi/tile_url", {
      data: request,
      signal: options?.signal,
    });
  }

  async getNDVIStats(request: NDVIStatsRequest): Promise<NDVIStatsResponse> {
    return this.request<NDVIStatsResponse>("/api/ndvi/stats", { data: request });
  }

  async getNDVITimeseries(
    request: NDVITimeseriesRequest
  ): Promise<NDVITimeseriesResponse> {
    return this.request<NDVITimeseriesResponse>("/api/ndvi/timeseries", {
      data: request,
    });
  }

  async getMultiIndices(
    request: MultiIndexRequest
  ): Promise<MultiIndexResponse> {
    return this.request<MultiIndexResponse>("/api/indices/multi", {
      data: request,
    });
  }

  async getZones(request: ZonesRequest): Promise<ZonesResponse> {
    return this.request<ZonesResponse>("/api/ndvi/zones", { data: request });
  }

  async getComparison(request: ComparisonRequest): Promise<ComparisonResponse> {
    return this.request<ComparisonResponse>("/api/ndvi/comparison", {
      data: request,
    });
  }

  async getWeatherForecast(
    request: WeatherForecastRequest,
    options?: { signal?: AbortSignal }
  ): Promise<WeatherResponse> {
    return this.request<WeatherResponse>("/api/weather/forecast", {
      data: request,
      signal: options?.signal,
    });
  }

  async getWeatherData(
    request: WeatherDataRequest,
    options?: { signal?: AbortSignal }
  ): Promise<WeatherResponse> {
    return this.request<WeatherResponse>("/api/weather/data", {
      data: request,
      signal: options?.signal,
    });
  }

  async getWeatherRange(
    request: WeatherDataRequest,
    options?: { signal?: AbortSignal }
  ): Promise<WeatherResponse> {
    const { lat, lon, start_date, end_date } = request;
    const today = formatDate(new Date());

    if (this.compareDateStrings(end_date, today) < 0) {
      return this.getWeatherData(request, options);
    }

    if (this.compareDateStrings(start_date, today) >= 0) {
      const forecast = await this.getWeatherForecast({
        lat,
        lon,
        forecast_days: this.getForecastDaysForDateWindow(today, end_date),
      }, options);

      return filterWeatherResponseByDateWindow(forecast, start_date, end_date);
    }

    const yesterday = formatDate(addDays(parseDate(today), -1));
    const [recentWeather, forecast] = await Promise.all([
      this.getWeatherData({
        lat,
        lon,
        start_date,
        end_date: yesterday,
      }, options),
      this.getWeatherForecast({
        lat,
        lon,
        forecast_days: this.getForecastDaysForDateWindow(today, end_date),
      }, options),
    ]);

    return mergeWeatherResponses(
      [
        filterWeatherResponseByDateWindow(recentWeather, start_date, yesterday),
        filterWeatherResponseByDateWindow(forecast, today, end_date),
      ],
      {
        start_date,
        end_date,
      }
    );
  }

  getRateLimitInfo(): RateLimitInfo | null {
    return this.rateLimitInfo;
  }

  isRateLimitWarning(): boolean {
    return this.rateLimitInfo ? this.rateLimitInfo.remaining < 10 : false;
  }

  shouldUseForecast(date: Date): boolean {
    return this.compareDateStrings(formatDate(date), formatDate(new Date())) >= 0;
  }

  getForecastDays(targetDate: Date): number {
    return this.getForecastDaysForDateWindow(formatDate(new Date()), formatDate(targetDate));
  }

  private compareDateStrings(left: string, right: string) {
    return left.localeCompare(right);
  }

  private getForecastDaysForDateWindow(startDate: string, endDate: string) {
    const diffDays = getDaysDifference(parseDate(startDate), parseDate(endDate));
    return Math.min(Math.max(diffDays + 1, 1), 16);
  }
}

export const apiService = new ApiService();
