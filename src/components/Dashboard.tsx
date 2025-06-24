import React, { useState, useEffect } from "react";
import {
  Calendar,
  Download,
  RefreshCw,
  TrendingUp,
  Cloud,
  AlertTriangle,
  BarChart3,
  Activity,
  Leaf,
  Target,
  ChevronDown,
  Eye,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { apiService } from "../services/api";
import { NDVIResponse, NDVIStatsResponse, WeatherResponse } from "../types/api";
import {
  WeatherDay,
  WeatherCodes,
  convertOpenMeteoWeatherData,
} from "../types/weather";
import {
  formatDate,
  addDays,
  getDaysDifference,
  generateDateRange,
} from "../utils/date";

interface NDVIAnalysis {
  averageNDVI: number;
  minNDVI: number;
  maxNDVI: number;
  stdNDVI: number;
  vegetationHealth: "Excellent" | "Good" | "Fair" | "Poor" | "Critical";
  healthColor: string;
  healthIcon: string;
  trend: "Improving" | "Stable" | "Declining";
  trendIcon: string;
  trendColor: string;
  recommendations: string[];
}

interface NDVIHistoryPoint {
  date: string;
  tileUrl: string;
  stats?: NDVIStatsResponse;
  analysis?: NDVIAnalysis;
}

export function Dashboard() {
  const { state, dispatch } = useApp();
  const [startDate, setStartDate] = useState(
    formatDate(addDays(new Date(), -30))
  );
  const [endDate, setEndDate] = useState(formatDate(new Date()));
  const [ndviHistory, setNdviHistory] = useState<NDVIHistoryPoint[]>([]);
  const [currentNDVIAnalysis, setCurrentNDVIAnalysis] =
    useState<NDVIAnalysis | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherDay[] | null>(null);
  const [isLoadingNDVI, setIsLoadingNDVI] = useState(false);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [selectedAnalysisMode, setSelectedAnalysisMode] = useState<
    "current" | "trend" | "comparison"
  >("current");
  const [showMobileControls, setShowMobileControls] = useState(false);

  const dateRangeDays = getDaysDifference(
    new Date(startDate),
    new Date(endDate)
  );
  const isValidDateRange = dateRangeDays >= 1 && dateRangeDays <= 365;

  useEffect(() => {
    if (!state.currentField) {
      dispatch({
        type: "SET_ERROR",
        payload:
          "No field selected. Please set up a field first to view analytics.",
      });
    } else {
      dispatch({ type: "SET_ERROR", payload: null });
    }
  }, [state.currentField]);

  // Analyze NDVI stats from API response
  const analyzeNDVIStats = (
    stats: NDVIStatsResponse,
    dateRange: string[]
  ): NDVIAnalysis => {
    const mean = stats.mean || 0;
    const min = stats.min || 0;
    const max = stats.max || 0;
    const std = stats.std || 0;

    let vegetationHealth: NDVIAnalysis["vegetationHealth"];
    let healthColor: string;
    let healthIcon: string;

    if (mean >= 0.8) {
      vegetationHealth = "Excellent";
      healthColor = "text-green-600";
      healthIcon = "🌿";
    } else if (mean >= 0.6) {
      vegetationHealth = "Good";
      healthColor = "text-green-500";
      healthIcon = "🌱";
    } else if (mean >= 0.4) {
      vegetationHealth = "Fair";
      healthColor = "text-yellow-500";
      healthIcon = "🌾";
    } else if (mean >= 0.2) {
      vegetationHealth = "Poor";
      healthColor = "text-orange-500";
      healthIcon = "🍂";
    } else {
      vegetationHealth = "Critical";
      healthColor = "text-red-500";
      healthIcon = "🥀";
    }

    // Simple trend analysis based on standard deviation
    let trend: NDVIAnalysis["trend"];
    if (std < 0.1) {
      trend = "Stable";
    } else if (mean > 0.5) {
      trend = "Improving";
    } else {
      trend = "Declining";
    }

    const trendIcon =
      trend === "Improving" ? "📈" : trend === "Stable" ? "➡️" : "📉";
    const trendColor =
      trend === "Improving"
        ? "text-green-600"
        : trend === "Stable"
        ? "text-blue-600"
        : "text-red-600";

    const recommendations = generateRecommendations(
      vegetationHealth,
      trend,
      std
    );

    return {
      averageNDVI: Math.round(mean * 1000) / 1000,
      minNDVI: Math.round(min * 1000) / 1000,
      maxNDVI: Math.round(max * 1000) / 1000,
      stdNDVI: Math.round(std * 1000) / 1000,
      vegetationHealth,
      healthColor,
      healthIcon,
      trend,
      trendIcon,
      trendColor,
      recommendations,
    };
  };

  const generateRecommendations = (
    health: NDVIAnalysis["vegetationHealth"],
    trend: NDVIAnalysis["trend"],
    std: number
  ): string[] => {
    const recommendations: string[] = [];

    if (health === "Critical" || health === "Poor") {
      recommendations.push(
        "Consider soil testing to identify nutrient deficiencies"
      );
      recommendations.push("Evaluate irrigation system efficiency");
      recommendations.push("Check for pest or disease issues");
    }

    if (trend === "Declining") {
      recommendations.push("Monitor weather patterns for stress factors");
      recommendations.push("Consider adjusting fertilization schedule");
      recommendations.push("Increase monitoring frequency");
    }

    if (std > 0.2) {
      recommendations.push(
        "High variability detected - consider zone-specific management"
      );
      recommendations.push("Investigate areas with low NDVI values");
    }

    if (health === "Excellent" && trend === "Improving") {
      recommendations.push("Maintain current management practices");
      recommendations.push(
        "Document successful strategies for future reference"
      );
    }

    if (health === "Fair") {
      recommendations.push("Consider targeted nutrient application");
      recommendations.push("Evaluate water management practices");
    }

    return recommendations.length > 0
      ? recommendations
      : ["Continue monitoring vegetation health regularly"];
  };

  const loadNDVIAnalytics = async () => {
    if (!state.currentField || !isValidDateRange) return;

    setIsLoadingNDVI(true);
    dispatch({ type: "SET_ERROR", payload: null });

    try {
      // Generate date range for analysis
      const dateRange = generateDateRange(
        new Date(startDate),
        new Date(endDate)
      );
      const history: NDVIHistoryPoint[] = [];

      // For demo purposes, we'll create multiple NDVI requests for trend analysis
      const sampleDates = dateRange.filter(
        (_, index) =>
          index % Math.max(1, Math.floor(dateRange.length / 10)) === 0
      );

      for (const date of sampleDates.slice(0, 10)) {
        // Limit to 10 points to avoid rate limits
        try {
          const dateStr = formatDate(date);

          // Get both tile URL and stats
          const [tileResponse, statsResponse] = await Promise.all([
            apiService.getNDVITiles({
              geometry: state.currentField.geometry,
              start_date: dateStr,
              end_date: dateStr,
            }),
            apiService.getNDVIStats({
              geometry: state.currentField.geometry,
              start_date: dateStr,
              end_date: dateStr,
            }),
          ]);

          const analysis = analyzeNDVIStats(statsResponse, [dateStr]);

          history.push({
            date: dateStr,
            tileUrl: tileResponse.tile_url,
            stats: statsResponse,
            analysis,
          });
        } catch (error) {
          console.warn(`Failed to load NDVI for ${formatDate(date)}:`, error);
        }
      }

      setNdviHistory(history);

      // Set current analysis to the most recent data point
      if (history.length > 0) {
        setCurrentNDVIAnalysis(history[history.length - 1].analysis || null);
      }
    } catch (error: any) {
      dispatch({
        type: "SET_ERROR",
        payload: `Failed to load NDVI analytics: ${error.message}`,
      });
      setNdviHistory([]);
      setCurrentNDVIAnalysis(null);
    } finally {
      setIsLoadingNDVI(false);
    }
  };

  const loadWeatherAnalytics = async () => {
    if (!state.currentField) return;

    setIsLoadingWeather(true);
    dispatch({ type: "SET_ERROR", payload: null });

    try {
      const [lat, lng] = state.currentField.center;
      const today = new Date();
      const selectedEndDate = new Date(endDate);

      let response: WeatherResponse;

      // Determine if we need forecast or historical data
      if (selectedEndDate > today) {
        // Future dates - use forecast
        const forecastDays = Math.min(
          16,
          Math.ceil(
            (selectedEndDate.getTime() - today.getTime()) /
              (1000 * 60 * 60 * 24)
          )
        );
        response = await apiService.getWeatherForecast({
          lat,
          lon: lng,
          forecast_days: forecastDays,
        });
      } else {
        // Past dates - use historical data
        response = await apiService.getWeatherData({
          lat,
          lon: lng,
          start_date: startDate,
          end_date: endDate,
        });
      }

      const weatherDays = convertOpenMeteoWeatherData(response);
      setWeatherData(weatherDays);
    } catch (error: any) {
      dispatch({
        type: "SET_ERROR",
        payload: `Failed to load weather data: ${error.message}`,
      });
      setWeatherData(null);
    } finally {
      setIsLoadingWeather(false);
    }
  };

  const getWeatherStats = () => {
    if (!weatherData) return null;

    const avgTempMax =
      weatherData.reduce((sum, day) => sum + day.tempMax, 0) /
      weatherData.length;
    const avgTempMin =
      weatherData.reduce((sum, day) => sum + day.tempMin, 0) /
      weatherData.length;
    const totalPrecipitation = weatherData.reduce(
      (sum, day) => sum + day.precipitation,
      0
    );
    const avgWindSpeed =
      weatherData.reduce((sum, day) => sum + day.windSpeed, 0) /
      weatherData.length;

    // Find most common weather code
    const weatherCodes = weatherData
      .filter((d) => d.weathercode)
      .map((d) => d.weathercode!);
    let dominantWeatherCode = null;
    if (weatherCodes.length > 0) {
      const mostCommonWeather = weatherCodes.reduce((acc, code) => {
        acc[code] = (acc[code] || 0) + 1;
        return acc;
      }, {} as Record<number, number>);

      dominantWeatherCode = parseInt(
        Object.entries(mostCommonWeather).sort(([, a], [, b]) => b - a)[0][0]
      );
    }

    return {
      avgTempMax: Math.round(avgTempMax * 10) / 10,
      avgTempMin: Math.round(avgTempMin * 10) / 10,
      totalPrecipitation: Math.round(totalPrecipitation * 10) / 10,
      avgWindSpeed: Math.round(avgWindSpeed * 10) / 10,
      dominantWeather: dominantWeatherCode
        ? WeatherCodes[dominantWeatherCode]
        : null,
    };
  };

  const getNDVITrendStats = () => {
    if (ndviHistory.length < 2) return null;

    const values = ndviHistory.map((h) => h.analysis?.averageNDVI || 0);
    const average = values.reduce((sum, val) => sum + val, 0) / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);

    // Calculate trend
    const firstHalf = values.slice(0, Math.floor(values.length / 2));
    const secondHalf = values.slice(Math.floor(values.length / 2));
    const firstAvg =
      firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
    const secondAvg =
      secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;
    const trendDirection =
      secondAvg > firstAvg
        ? "Improving"
        : secondAvg < firstAvg
        ? "Declining"
        : "Stable";
    const trendPercentage = Math.abs(((secondAvg - firstAvg) / firstAvg) * 100);

    return {
      average: Math.round(average * 1000) / 1000,
      min: Math.round(min * 1000) / 1000,
      max: Math.round(max * 1000) / 1000,
      trendDirection,
      trendPercentage: Math.round(trendPercentage * 10) / 10,
      dataPoints: values.length,
    };
  };

  const weatherStats = getWeatherStats();
  const ndviTrendStats = getNDVITrendStats();
  const rateLimitInfo = apiService.getRateLimitInfo();

  return (
    <div className="h-full bg-gray-50 overflow-y-auto pb-16 md:pb-0">
      <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-4 md:space-y-6">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-4 md:p-6">
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">
            Advanced Agricultural Analytics Dashboard
          </h2>
          <p className="text-sm md:text-base text-gray-600">
            Comprehensive vegetation health analysis with real-time statistics,
            weather monitoring, and trend analysis powered by Open-Meteo and
            Google Earth Engine.
          </p>
        </div>

        {/* Analysis Mode Selector */}
        <div className="bg-white rounded-lg shadow-sm p-4 md:p-6">
          <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-4">
            Analysis Mode
          </h3>
          <div className="flex bg-gray-100 rounded-lg p-1">
            {[
              {
                mode: "current" as const,
                label: "Current",
                fullLabel: "Current Analysis",
                icon: Target,
              },
              {
                mode: "trend" as const,
                label: "Trend",
                fullLabel: "Trend Analysis",
                icon: TrendingUp,
              },
              {
                mode: "comparison" as const,
                label: "History",
                fullLabel: "Historical Comparison",
                icon: BarChart3,
              },
            ].map(({ mode, label, fullLabel, icon: Icon }) => (
              <button
                key={mode}
                onClick={() => setSelectedAnalysisMode(mode)}
                className={`flex items-center gap-2 px-2 md:px-4 py-2 rounded-md text-sm font-medium transition-colors flex-1 justify-center touch-manipulation ${
                  selectedAnalysisMode === mode
                    ? "bg-white text-green-700 shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="md:hidden">{label}</span>
                <span className="hidden md:inline">{fullLabel}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Controls Toggle */}
        <div className="md:hidden bg-white rounded-lg shadow-sm">
          <button
            onClick={() => setShowMobileControls(!showMobileControls)}
            className="w-full flex items-center justify-between p-4 text-left"
          >
            <span className="font-medium text-gray-900">Analysis Controls</span>
            <ChevronDown
              className={`h-5 w-5 text-gray-500 transition-transform ${
                showMobileControls ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        {/* Date Range Controls */}
        <div
          className={`bg-white rounded-lg shadow-sm p-4 md:p-6 ${
            showMobileControls || "hidden md:block"
          }`}
        >
          <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-4">
            Analysis Period
          </h3>

          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center gap-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <label className="text-sm font-medium text-gray-700">
                  Start Date:
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 text-base"
                />
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-700">
                  End Date:
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 text-base"
                />
              </div>

              <div className="text-sm text-gray-600">
                ({dateRangeDays} days selected)
              </div>
            </div>

            {/* Quick Date Presets */}
            <div className="flex flex-wrap gap-2">
              {[
                { label: "7 Days", days: 7 },
                { label: "30 Days", days: 30 },
                { label: "90 Days", days: 90 },
                { label: "1 Year", days: 365 },
              ].map(({ label, days }) => (
                <button
                  key={days}
                  onClick={() => {
                    const end = new Date();
                    const start = addDays(end, -days);
                    setEndDate(formatDate(end));
                    setStartDate(formatDate(start));
                  }}
                  className="px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors touch-manipulation"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {!isValidDateRange && (
            <div className="mt-2 flex items-center gap-2 text-amber-600">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-sm">
                Date range must be between 1 and 365 days.
              </span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div
          className={`flex flex-col md:flex-row gap-4 ${
            showMobileControls || "hidden md:flex"
          }`}
        >
          <button
            onClick={loadNDVIAnalytics}
            disabled={!state.currentField || !isValidDateRange || isLoadingNDVI}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-green-700 transition-colors touch-manipulation"
          >
            {isLoadingNDVI ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Leaf className="h-4 w-4" />
            )}
            Analyze NDVI Data
          </button>

          <button
            onClick={loadWeatherAnalytics}
            disabled={!state.currentField || isLoadingWeather}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors touch-manipulation"
          >
            {isLoadingWeather ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Cloud className="h-4 w-4" />
            )}
            Get Weather Data
          </button>
        </div>

        {/* Error Display */}
        {state.error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-700 text-sm">{state.error}</p>
          </div>
        )}

        {/* Rate Limit Info */}
        {rateLimitInfo && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">
                API Rate Limit Status
              </span>
              <span className="text-sm font-medium text-gray-900">
                {rateLimitInfo.remaining} / {rateLimitInfo.limit} requests
                remaining
              </span>
            </div>
            <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-300 ${
                  rateLimitInfo.remaining / rateLimitInfo.limit > 0.5
                    ? "bg-green-500"
                    : rateLimitInfo.remaining / rateLimitInfo.limit > 0.2
                    ? "bg-yellow-500"
                    : "bg-red-500"
                }`}
                style={{
                  width: `${
                    (rateLimitInfo.remaining / rateLimitInfo.limit) * 100
                  }%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Current NDVI Analysis */}
        {currentNDVIAnalysis && selectedAnalysisMode === "current" && (
          <div className="bg-white rounded-lg shadow-sm p-4 md:p-6">
            <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-6">
              Current Vegetation Health Analysis
            </h3>

            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-6 mb-6">
              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 md:p-6">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">
                    {currentNDVIAnalysis.healthIcon}
                  </span>
                  <div>
                    <div className="text-sm font-medium text-gray-700">
                      Vegetation Health
                    </div>
                    <div
                      className={`text-lg md:text-xl font-bold ${currentNDVIAnalysis.healthColor}`}
                    >
                      {currentNDVIAnalysis.vegetationHealth}
                    </div>
                  </div>
                </div>
                <div className="text-sm text-gray-600">
                  Mean NDVI: {currentNDVIAnalysis.averageNDVI}
                </div>
              </div>

              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 md:p-6">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">
                    {currentNDVIAnalysis.trendIcon}
                  </span>
                  <div>
                    <div className="text-sm font-medium text-gray-700">
                      Trend Direction
                    </div>
                    <div
                      className={`text-lg md:text-xl font-bold ${currentNDVIAnalysis.trendColor}`}
                    >
                      {currentNDVIAnalysis.trend}
                    </div>
                  </div>
                </div>
                <div className="text-sm text-gray-600">
                  Std Dev: {currentNDVIAnalysis.stdNDVI}
                </div>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 md:p-6">
                <div className="flex items-center gap-3 mb-2">
                  <Activity className="h-6 md:h-8 w-6 md:w-8 text-purple-600" />
                  <div>
                    <div className="text-sm font-medium text-gray-700">
                      NDVI Range
                    </div>
                    <div className="text-lg md:text-xl font-bold text-purple-600">
                      {currentNDVIAnalysis.minNDVI} -{" "}
                      {currentNDVIAnalysis.maxNDVI}
                    </div>
                  </div>
                </div>
                <div className="text-sm text-gray-600">Min to Max values</div>
              </div>

              <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4 md:p-6">
                <div className="flex items-center gap-3 mb-2">
                  <BarChart3 className="h-6 md:h-8 w-6 md:w-8 text-orange-600" />
                  <div>
                    <div className="text-sm font-medium text-gray-700">
                      Variability
                    </div>
                    <div className="text-lg md:text-xl font-bold text-orange-600">
                      {currentNDVIAnalysis.stdNDVI > 0.2
                        ? "High"
                        : currentNDVIAnalysis.stdNDVI > 0.1
                        ? "Medium"
                        : "Low"}
                    </div>
                  </div>
                </div>
                <div className="text-sm text-gray-600">Field uniformity</div>
              </div>
            </div>

            {/* Recommendations */}
            <div className="bg-blue-50 rounded-lg p-4 md:p-6">
              <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-600" />
                Management Recommendations
              </h4>
              <ul className="space-y-2">
                {currentNDVIAnalysis.recommendations.map((rec, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 text-sm text-gray-700"
                  >
                    <span className="text-blue-600 mt-1">•</span>
                    {rec}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Trend Analysis */}
        {ndviTrendStats && selectedAnalysisMode === "trend" && (
          <div className="bg-white rounded-lg shadow-sm p-4 md:p-6">
            <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-6">
              NDVI Trend Analysis
            </h3>

            {/* Trend Statistics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm font-medium text-gray-700 mb-1">
                  Average NDVI
                </div>
                <div className="text-xl md:text-2xl font-bold text-gray-900">
                  {ndviTrendStats.average}
                </div>
              </div>

              <div className="bg-green-50 rounded-lg p-4">
                <div className="text-sm font-medium text-gray-700 mb-1">
                  Maximum NDVI
                </div>
                <div className="text-xl md:text-2xl font-bold text-green-600">
                  {ndviTrendStats.max}
                </div>
              </div>

              <div className="bg-red-50 rounded-lg p-4">
                <div className="text-sm font-medium text-gray-700 mb-1">
                  Minimum NDVI
                </div>
                <div className="text-xl md:text-2xl font-bold text-red-600">
                  {ndviTrendStats.min}
                </div>
              </div>

              <div className="bg-blue-50 rounded-lg p-4">
                <div className="text-sm font-medium text-gray-700 mb-1">
                  Data Points
                </div>
                <div className="text-xl md:text-2xl font-bold text-blue-600">
                  {ndviTrendStats.dataPoints}
                </div>
              </div>
            </div>

            {/* Trend Direction */}
            <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-4 md:p-6 mb-6">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">
                    Overall Trend
                  </h4>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">
                      {ndviTrendStats.trendDirection === "Improving"
                        ? "📈"
                        : ndviTrendStats.trendDirection === "Declining"
                        ? "📉"
                        : "➡️"}
                    </span>
                    <span
                      className={`text-lg md:text-xl font-bold ${
                        ndviTrendStats.trendDirection === "Improving"
                          ? "text-green-600"
                          : ndviTrendStats.trendDirection === "Declining"
                          ? "text-red-600"
                          : "text-blue-600"
                      }`}
                    >
                      {ndviTrendStats.trendDirection}
                    </span>
                  </div>
                </div>
                <div className="text-left md:text-right">
                  <div className="text-sm text-gray-600">Change Rate</div>
                  <div
                    className={`text-lg font-bold ${
                      ndviTrendStats.trendDirection === "Improving"
                        ? "text-green-600"
                        : ndviTrendStats.trendDirection === "Declining"
                        ? "text-red-600"
                        : "text-blue-600"
                    }`}
                  >
                    {ndviTrendStats.trendPercentage}%
                  </div>
                </div>
              </div>
            </div>

            {/* Simple Trend Visualization */}
            <div className="bg-gray-50 rounded-lg p-4 md:p-6">
              <h4 className="font-semibold text-gray-900 mb-4">
                NDVI Timeline
              </h4>
              <div className="space-y-3">
                {ndviHistory.map((point, index) => (
                  <div
                    key={point.date}
                    className="flex items-center gap-2 md:gap-4"
                  >
                    <div className="text-xs md:text-sm text-gray-600 w-16 md:w-24 flex-shrink-0">
                      {new Date(point.date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </div>
                    <div className="flex-1 bg-white rounded-full h-6 relative overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-red-400 via-yellow-400 to-green-500 rounded-full transition-all duration-500"
                        style={{
                          width: `${
                            ((point.analysis?.averageNDVI || 0) + 1) * 50
                          }%`,
                        }}
                      />
                      <div className="absolute inset-0 flex items-center justify-center text-xs font-medium text-gray-700">
                        {point.analysis?.averageNDVI || "N/A"}
                      </div>
                    </div>
                    <div className="text-xs md:text-sm text-gray-500 w-12 md:w-16 flex-shrink-0">
                      {point.analysis?.vegetationHealth || "N/A"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Historical Comparison */}
        {ndviHistory.length > 0 && selectedAnalysisMode === "comparison" && (
          <div className="bg-white rounded-lg shadow-sm p-4 md:p-6">
            <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-6">
              Historical NDVI Comparison
            </h3>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Mean NDVI
                    </th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Min/Max
                    </th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Health Status
                    </th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Std Dev
                    </th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {ndviHistory.map((point, index) => (
                    <tr key={point.date} className="hover:bg-gray-50">
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm font-medium text-gray-900">
                        {new Date(point.date).toLocaleDateString("en-US", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}
                      </td>
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm text-gray-500">
                        <div className="flex items-center gap-2">
                          <div className="w-8 md:w-12 h-2 md:h-3 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-red-400 via-yellow-400 to-green-500"
                              style={{
                                width: `${
                                  ((point.analysis?.averageNDVI || 0) + 1) * 50
                                }%`,
                              }}
                            />
                          </div>
                          <span className="font-medium">
                            {point.analysis?.averageNDVI || "N/A"}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm text-gray-500">
                        {point.stats
                          ? `${point.stats.min?.toFixed(
                              3
                            )} / ${point.stats.max?.toFixed(3)}`
                          : "N/A"}
                      </td>
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm text-gray-500">
                        <div className="flex items-center gap-2">
                          <span>{point.analysis?.healthIcon}</span>
                          <span className={point.analysis?.healthColor}>
                            {point.analysis?.vegetationHealth}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm text-gray-500">
                        {point.stats?.std?.toFixed(3) || "N/A"}
                      </td>
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm text-gray-500">
                        <button
                          onClick={() =>
                            navigator.clipboard.writeText(point.tileUrl)
                          }
                          className="text-blue-600 hover:text-blue-800 transition-colors touch-manipulation"
                        >
                          Copy URL
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Enhanced Weather Analytics */}
        {weatherData && weatherStats && (
          <div className="bg-white rounded-lg shadow-sm p-4 md:p-6">
            <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Cloud className="h-5 w-5" />
              Weather Impact Analysis
            </h3>

            {/* Enhanced Weather Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {weatherStats.dominantWeather && (
                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">
                      {weatherStats.dominantWeather.icon}
                    </span>
                    <span className="text-sm font-medium text-gray-700">
                      Dominant Weather
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    {weatherStats.dominantWeather.description}
                  </p>
                </div>
              )}

              <div className="bg-red-50 rounded-lg p-4">
                <div className="text-sm font-medium text-gray-700 mb-1">
                  Temperature Range
                </div>
                <div className="text-lg md:text-xl font-bold text-gray-900">
                  {weatherStats.avgTempMax}° / {weatherStats.avgTempMin}°C
                </div>
                <div className="text-xs text-gray-500">Average daily range</div>
              </div>

              <div className="bg-green-50 rounded-lg p-4">
                <div className="text-sm font-medium text-gray-700 mb-1">
                  Total Precipitation
                </div>
                <div className="text-lg md:text-xl font-bold text-gray-900">
                  {weatherStats.totalPrecipitation} mm
                </div>
                <div className="text-xs text-gray-500">
                  Over selected period
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm font-medium text-gray-700 mb-1">
                  Avg Wind Speed
                </div>
                <div className="text-lg md:text-xl font-bold text-gray-900">
                  {weatherStats.avgWindSpeed} km/h
                </div>
                <div className="text-xs text-gray-500">
                  Maximum daily average
                </div>
              </div>
            </div>

            {/* Enhanced Daily Weather Table */}
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Weather
                    </th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Temperature
                    </th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Precipitation
                    </th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Wind Speed
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {weatherData.map((day) => (
                    <tr key={day.date} className="hover:bg-gray-50">
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm font-medium text-gray-900">
                        {new Date(day.date).toLocaleDateString("en-US", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}
                      </td>
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm text-gray-500">
                        <div className="flex items-center gap-2">
                          {day.weathercode && WeatherCodes[day.weathercode] ? (
                            <>
                              <span className="text-lg">
                                {WeatherCodes[day.weathercode].icon}
                              </span>
                              <span className="hidden md:inline">
                                {WeatherCodes[day.weathercode].description}
                              </span>
                            </>
                          ) : (
                            <span className="text-sm text-gray-400">
                              Weather data
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm text-gray-500">
                        {day.tempMax}° / {day.tempMin}°C
                      </td>
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm text-gray-500">
                        {day.precipitation} mm
                      </td>
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm text-gray-500">
                        {day.windSpeed} km/h
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Field Information */}
        {state.currentField && (
          <div className="bg-white rounded-lg shadow-sm p-4 md:p-6">
            <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-4">
              Field Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="text-sm font-medium text-gray-700">
                  Field Name:
                </span>
                <p className="text-gray-900">{state.currentField.name}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-700">
                  Center Coordinates:
                </span>
                <p className="text-gray-900">
                  {state.currentField.center[0].toFixed(4)}°,{" "}
                  {state.currentField.center[1].toFixed(4)}°
                </p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-700">
                  Created:
                </span>
                <p className="text-gray-900">
                  {new Date(state.currentField.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-700">
                  Polygon Points:
                </span>
                <p className="text-gray-900">
                  {state.currentField.geometry[0].length - 1} vertices
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
