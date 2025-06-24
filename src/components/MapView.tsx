import React, { useState, useEffect } from "react";
import { MapContainer, TileLayer, Polygon, Marker, Popup } from "react-leaflet";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Layers,
  Cloud,
  TrendingUp,
  ChevronDown,
  Eye,
  EyeOff,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { apiService } from "../services/api";
import { NDVIResponse, WeatherResponse } from "../types/api";
import {
  WeatherDay,
  WeatherCodes,
  convertOpenMeteoWeatherData,
} from "../types/weather";
import { formatDate, addDays, getRelativeDateString } from "../utils/date";
import L from "leaflet";

type LayerMode = "ndvi" | "weather" | "both";

interface LayerVisibility {
  ndvi: boolean;
  weather: boolean;
}

export function MapView() {
  const { state, dispatch, t } = useApp();
  const [layerMode, setLayerMode] = useState<LayerMode>("ndvi");
  const [layerVisibility, setLayerVisibility] = useState<LayerVisibility>({
    ndvi: true,
    weather: true,
  });
  const [ndviTileUrl, setNdviTileUrl] = useState<string | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherDay[] | null>(null);
  const [isLoadingNDVI, setIsLoadingNDVI] = useState(false);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [showMobileControls, setShowMobileControls] = useState(false);

  const selectedDateStr = formatDate(state.selectedDate);
  // Calculate date range: 7 days before selected date to selected date
  const startDate = addDays(state.selectedDate, -7);
  const startDateStr = formatDate(startDate);

  // Load data when date or field changes
  useEffect(() => {
    if (state.currentField) {
      loadData();
    } else {
      // Show warning when no field is selected
      if (state.currentView === "map") {
        dispatch({
          type: "SET_ERROR",
          payload: t.mapView.errors.noField,
        });
      }
    }
  }, [state.selectedDate, state.currentField, layerMode]);

  const loadData = async () => {
    if (!state.currentField) return;

    dispatch({ type: "SET_ERROR", payload: null });

    try {
      if (layerMode === "ndvi" || layerMode === "both") {
        await loadNDVIData();
      }
      if (layerMode === "weather" || layerMode === "both") {
        await loadWeatherData();
      }
    } catch (error: any) {
      dispatch({ type: "SET_ERROR", payload: error.message });
    }
  };

  const loadNDVIData = async () => {
    if (!state.currentField) return;

    setIsLoadingNDVI(true);
    try {
      const response: NDVIResponse = await apiService.getNDVITiles({
        geometry: state.currentField.geometry,
        start_date: startDateStr,
        end_date: selectedDateStr,
      });

      setNdviTileUrl(response.tile_url);
    } catch (error: any) {
      dispatch({
        type: "SET_ERROR",
        payload: `${t.mapView.errors.ndviLoadError}: ${error.message}`,
      });
      setNdviTileUrl(null);
    } finally {
      setIsLoadingNDVI(false);
    }
  };

  const loadWeatherData = async () => {
    if (!state.currentField) return;

    setIsLoadingWeather(true);
    try {
      const [lat, lng] = state.currentField.center;
      let response: WeatherResponse;

      // Improved weather data loading logic
      if (apiService.shouldUseForecast(state.selectedDate)) {
        // For today and future dates, use forecast
        const forecastDays = apiService.getForecastDays(state.selectedDate);
        response = await apiService.getWeatherForecast({
          lat,
          lon: lng,
          forecast_days: forecastDays,
        });
      } else {
        // For past dates, use historical data
        response = await apiService.getWeatherData({
          lat,
          lon: lng,
          start_date: startDateStr,
          end_date: selectedDateStr,
        });
      }

      const weatherDays = convertOpenMeteoWeatherData(response);
      setWeatherData(weatherDays);
    } catch (error: any) {
      dispatch({
        type: "SET_ERROR",
        payload: `${t.mapView.errors.weatherLoadError}: ${error.message}`,
      });
      setWeatherData(null);
    } finally {
      setIsLoadingWeather(false);
    }
  };

  const navigateDate = (direction: "prev" | "next") => {
    const newDate = addDays(state.selectedDate, direction === "next" ? 1 : -1);
    dispatch({ type: "SET_SELECTED_DATE", payload: newDate });
  };

  const getCurrentWeather = (): WeatherDay | null => {
    if (!weatherData) return null;
    return weatherData.find((day) => day.date === selectedDateStr) || null;
  };

  const toggleLayerVisibility = (layer: keyof LayerVisibility) => {
    setLayerVisibility((prev) => ({
      ...prev,
      [layer]: !prev[layer],
    }));
  };

  const currentWeather = getCurrentWeather();

  // Rate limit warning
  const rateLimitInfo = apiService.getRateLimitInfo();
  const showRateWarning = apiService.isRateLimitWarning();

  return (
    <div className="h-full flex flex-col bg-gray-50 pb-20 md:pb-0">
      {/* Mobile Controls Toggle */}
      <div className="md:hidden bg-white border-b border-gray-200">
        <button
          onClick={() => setShowMobileControls(!showMobileControls)}
          className="w-full flex items-center justify-between p-4 text-left"
        >
          <span className="font-medium text-gray-900">
            {t.navigation.mapControls}
          </span>
          <ChevronDown
            className={`h-5 w-5 text-gray-500 transition-transform ${
              showMobileControls ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {/* Header Controls */}
      <div
        className={`bg-white border-b border-gray-200 ${
          showMobileControls || "hidden md:block"
        }`}
      >
        <div className="p-4 max-w-7xl mx-auto space-y-4">
          {/* Date Navigation */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigateDate("prev")}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors touch-manipulation"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg min-w-0">
                <Calendar className="h-4 w-4 text-gray-500 flex-shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium text-gray-900 text-sm md:text-base">
                    {getRelativeDateString(state.selectedDate, t)}
                  </div>
                  <div className="text-xs text-gray-500">
                    ({selectedDateStr})
                  </div>
                </div>
              </div>

              <button
                onClick={() => navigateDate("next")}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors touch-manipulation"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            <input
              type="date"
              value={selectedDateStr}
              onChange={(e) =>
                dispatch({
                  type: "SET_SELECTED_DATE",
                  payload: new Date(e.target.value),
                })
              }
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 text-base"
            />

            {/* Date Range Indicator */}
            <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 rounded-lg border border-blue-200">
              <span className="text-sm text-blue-700 font-medium">
                {t.mapView.dataRange}:
              </span>
              <span className="text-sm text-blue-600">
                {startDateStr} → {selectedDateStr}
              </span>
              <span className="text-xs text-blue-500">
                (7 {t.mapView.days})
              </span>
            </div>
          </div>

          {/* Layer Controls */}
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">
                {t.mapView.layerMode}:
              </span>
            </div>
            <div className="flex bg-gray-100 rounded-lg p-1">
              {[
                {
                  mode: "ndvi" as LayerMode,
                  label: t.mapView.ndvi,
                  icon: TrendingUp,
                },
                {
                  mode: "weather" as LayerMode,
                  label: t.mapView.weather,
                  icon: Cloud,
                },
                {
                  mode: "both" as LayerMode,
                  label: t.mapView.both,
                  icon: Layers,
                },
              ].map(({ mode, label, icon: Icon }) => (
                <button
                  key={mode}
                  onClick={() => setLayerMode(mode)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors flex-1 justify-center touch-manipulation ${
                    layerMode === mode
                      ? "bg-white text-green-700 shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>

            {/* Layer Visibility Controls for 'both' mode */}
            {layerMode === "both" && (
              <div className="flex items-center gap-2 ml-0 md:ml-4">
                <button
                  onClick={() => toggleLayerVisibility("ndvi")}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors ${
                    layerVisibility.ndvi
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {layerVisibility.ndvi ? (
                    <Eye className="h-3 w-3" />
                  ) : (
                    <EyeOff className="h-3 w-3" />
                  )}
                  {t.mapView.ndvi}
                </button>
                <button
                  onClick={() => toggleLayerVisibility("weather")}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors ${
                    layerVisibility.weather
                      ? "bg-blue-100 text-blue-700"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {layerVisibility.weather ? (
                    <Eye className="h-3 w-3" />
                  ) : (
                    <EyeOff className="h-3 w-3" />
                  )}
                  {t.mapView.weather}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Rate Limit Warning */}
      {showRateWarning && rateLimitInfo && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
          <div className="max-w-7xl mx-auto">
            <p className="text-yellow-700 text-sm">
              ⚠️ {t.dashboard.rateLimitWarning}: {rateLimitInfo.remaining}{" "}
              {t.dashboard.requestsRemaining} {rateLimitInfo.limit}
            </p>
          </div>
        </div>
      )}

      {/* Error Display */}
      {state.error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4">
          <div className="max-w-7xl mx-auto">
            <p className="text-red-700 text-sm">{state.error}</p>
          </div>
        </div>
      )}

      {/* Loading Status */}
      {(isLoadingNDVI || isLoadingWeather) && (
        <div className="bg-blue-50 border-l-4 border-blue-400 p-4">
          <div className="max-w-7xl mx-auto">
            <p className="text-blue-700 text-sm">
              {isLoadingNDVI && isLoadingWeather
                ? t.mapView.loading.both
                : isLoadingNDVI
                ? t.mapView.loading.ndvi
                : t.mapView.loading.weather}{" "}
              {startDateStr} - {selectedDateStr}...
            </p>
          </div>
        </div>
      )}

      {/* Weather Info Bar */}
      {currentWeather && (layerMode === "weather" || layerMode === "both") && (
        <div className="bg-white border-b border-gray-200 p-4">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-3">
                {currentWeather.weathercode &&
                WeatherCodes[currentWeather.weathercode] ? (
                  <>
                    <span className="text-2xl">
                      {WeatherCodes[currentWeather.weathercode].icon}
                    </span>
                    <span className="font-medium text-gray-900 text-sm md:text-base">
                      {WeatherCodes[currentWeather.weathercode].description}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-2xl">🌤️</span>
                    <span className="font-medium text-gray-900 text-sm md:text-base">
                      {t.mapView.legends.weatherData}
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs md:text-sm text-gray-600">
                <span>
                  🌡️ {currentWeather.tempMax}°C / {currentWeather.tempMin}°C
                </span>
                <span>🌧️ {currentWeather.precipitation}mm</span>
                <span>💨 {currentWeather.windSpeed} km/h</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Map */}
      <div className="flex-1 relative">
        <MapContainer
          center={
            state.currentField ? state.currentField.center : [50.45, 30.52]
          }
          zoom={state.currentField ? 15 : 10}
          className="h-full w-full"
          zoomControl={false}
        >
          {/* Satellite imagery base layer */}
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            attribution="Esri, DigitalGlobe, GeoEye, Earthstar Geographics, CNES/Airbus DS, USDA, USGS, AeroGRID, IGN, and the GIS User Community"
            zIndex={1}
          />

          {/* Labels overlay for hybrid effect */}
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
            attribution="Esri"
            zIndex={2}
            opacity={0.8}
          />

          {/* NDVI Overlay */}
          {ndviTileUrl &&
            (layerMode === "ndvi" ||
              (layerMode === "both" && layerVisibility.ndvi)) && (
              <TileLayer
                url={ndviTileUrl}
                opacity={layerMode === "both" ? 0.6 : 0.7}
                attribution="NDVI Data via Google Earth Engine"
                zIndex={3}
              />
            )}

          {/* Field Polygon */}
          {state.currentField && (
            <Polygon
              positions={state.currentField.geometry[0].map((coord) => [
                coord[1],
                coord[0],
              ])}
              pathOptions={{
                color: "#22c55e",
                weight: 3,
                fillOpacity: 0.1,
              }}
            />
          )}

          {/* Weather Marker */}
          {state.currentField &&
            (layerMode === "weather" ||
              (layerMode === "both" && layerVisibility.weather)) &&
            currentWeather && (
              <Marker position={state.currentField.center}>
                <Popup>
                  <div className="p-2">
                    <div className="flex items-center gap-2 mb-2">
                      {currentWeather.weathercode &&
                      WeatherCodes[currentWeather.weathercode] ? (
                        <>
                          <span className="text-lg">
                            {WeatherCodes[currentWeather.weathercode].icon}
                          </span>
                          <strong>
                            {
                              WeatherCodes[currentWeather.weathercode]
                                .description
                            }
                          </strong>
                        </>
                      ) : (
                        <strong>
                          {t.mapView.weatherInfo.weatherInformation}
                        </strong>
                      )}
                    </div>
                    <div className="space-y-1 text-sm">
                      <div>
                        {t.mapView.weatherInfo.temperature}:{" "}
                        {currentWeather.tempMax}°C / {currentWeather.tempMin}°C
                      </div>
                      <div>
                        {t.mapView.weatherInfo.precipitation}:{" "}
                        {currentWeather.precipitation}mm
                      </div>
                      <div>
                        {t.mapView.weatherInfo.windSpeed}:{" "}
                        {currentWeather.windSpeed} km/h
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            )}
        </MapContainer>

        {/* Mobile Zoom Controls */}
        <div className="md:hidden absolute top-4 right-4 z-[1000] flex flex-col gap-2">
          <button
            onClick={() => {
              const map = (window as any).leafletMap;
              if (map) map.zoomIn();
            }}
            className="w-12 h-12 bg-white rounded-lg shadow-lg flex items-center justify-center text-gray-700 hover:bg-gray-50 active:bg-gray-100 text-xl font-bold touch-manipulation"
          >
            +
          </button>
          <button
            onClick={() => {
              const map = (window as any).leafletMap;
              if (map) map.zoomOut();
            }}
            className="w-12 h-12 bg-white rounded-lg shadow-lg flex items-center justify-center text-gray-700 hover:bg-gray-50 active:bg-gray-100 text-xl font-bold touch-manipulation"
          >
            −
          </button>
        </div>
      </div>

      {/* Legends */}
      <div className="absolute bottom-24 md:bottom-4 left-4 space-y-2 z-[1000]">
        {/* NDVI Legend */}
        {(layerMode === "ndvi" ||
          (layerMode === "both" && layerVisibility.ndvi)) && (
          <div className="bg-white rounded-lg shadow-lg p-4 max-w-xs">
            <h4 className="font-medium text-gray-900 mb-2 text-sm">
              {t.mapView.legends.ndviScale}
            </h4>
            <div className="flex items-center gap-2">
              <div className="w-16 md:w-20 h-3 md:h-4 bg-gradient-to-r from-red-500 via-yellow-500 to-green-500 rounded"></div>
              <div className="text-xs text-gray-600">
                <span>-1.0</span>
                <span className="mx-2 md:mx-4">0</span>
                <span>1.0</span>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {t.mapView.legends.poorVegetation},{" "}
              {t.mapView.legends.healthyVegetation}
            </p>
            <div className="mt-2 pt-2 border-t border-gray-200">
              <p className="text-xs text-gray-600">
                {t.mapView.legends.dataFrom}: {startDateStr} - {selectedDateStr}
              </p>
            </div>
          </div>
        )}

        {/* Weather Legend */}
        {(layerMode === "weather" ||
          (layerMode === "both" && layerVisibility.weather)) && (
          <div className="bg-white rounded-lg shadow-lg p-4 max-w-xs">
            <h4 className="font-medium text-gray-900 mb-2 text-sm flex items-center gap-2">
              <Cloud className="h-4 w-4" />
              {t.mapView.legends.weatherData}
            </h4>
            <p className="text-xs text-gray-500">
              {t.mapView.legends.openMeteoInfo}
            </p>
            <div className="mt-2 pt-2 border-t border-gray-200">
              <p className="text-xs text-gray-600">
                {t.mapView.legends.date}: {selectedDateStr}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
