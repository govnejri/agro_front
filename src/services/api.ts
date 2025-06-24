import { 
  NDVIRequest, 
  NDVIResponse, 
  NDVIStatsRequest,
  NDVIStatsResponse,
  WeatherForecastRequest,
  WeatherDataRequest,
  WeatherResponse, 
  ApiError, 
  RateLimitInfo 
} from '../types/api';

// Используем environment variable для API URL
const BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

class ApiService {
  private rateLimitInfo: RateLimitInfo | null = null;

  private async request<T>(endpoint: string, data: any): Promise<T> {
    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      // Update rate limit info from headers
      this.updateRateLimitInfo(response);

      if (!response.ok) {
        let errorMessage = `API Error: ${response.status} ${response.statusText}`;
        
        try {
          const errorData = await response.json();
          if (errorData.detail) {
            errorMessage = errorData.detail;
          }
        } catch {
          // If we can't parse error response, use default message
        }

        const error: ApiError = {
          message: errorMessage,
          status: response.status,
        };
        throw error;
      }

      return await response.json();
    } catch (error) {
      if (error instanceof Error) {
        throw {
          message: error.message,
          status: 0,
        } as ApiError;
      }
      throw error;
    }
  }

  private updateRateLimitInfo(response: Response) {
    const limit = response.headers.get('X-RateLimit-Limit');
    const remaining = response.headers.get('X-RateLimit-Remaining');
    const reset = response.headers.get('X-RateLimit-Reset');

    if (limit && remaining && reset) {
      this.rateLimitInfo = {
        limit: parseInt(limit),
        remaining: parseInt(remaining),
        reset: parseInt(reset),
      };
    }
  }

  async getNDVITiles(request: NDVIRequest): Promise<NDVIResponse> {
    return this.request<NDVIResponse>('/api/ndvi/tile_url', request);
  }

  async getNDVIStats(request: NDVIStatsRequest): Promise<NDVIStatsResponse> {
    return this.request<NDVIStatsResponse>('/api/ndvi/stats', request);
  }

  async getWeatherForecast(request: WeatherForecastRequest): Promise<WeatherResponse> {
    return this.request<WeatherResponse>('/api/weather/forecast', request);
  }

  async getWeatherData(request: WeatherDataRequest): Promise<WeatherResponse> {
    return this.request<WeatherResponse>('/api/weather/data', request);
  }

  getRateLimitInfo(): RateLimitInfo | null {
    return this.rateLimitInfo;
  }

  isRateLimitWarning(): boolean {
    return this.rateLimitInfo ? this.rateLimitInfo.remaining < 10 : false;
  }

  // Helper method to determine if we should use forecast or historical data
  shouldUseForecast(date: Date): boolean {
    const today = new Date();
    const diffTime = date.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Use forecast for today and future dates
    return diffDays >= 0;
  }

  // Helper method to get appropriate forecast days
  getForecastDays(targetDate: Date): number {
    const today = new Date();
    const diffTime = targetDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Ensure we get at least the target date, max 16 days
    return Math.min(Math.max(diffDays + 1, 1), 16);
  }
}

export const apiService = new ApiService();