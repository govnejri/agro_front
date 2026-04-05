import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  MapContainer,
  Marker,
  Polygon,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import {
  ArrowRight,
  BarChart3,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Eye,
  EyeOff,
  FolderKanban,
  Layers,
  MapPinned,
  TrendingUp,
} from "lucide-react";
import { useApp } from "../context/useApp";
import { apiService } from "../services/api";
import { NDVIResponse, WeatherResponse } from "../types/api";
import {
  WeatherCodes,
  WeatherDay,
  convertOpenMeteoWeatherData,
} from "../types/weather";
import {
  addDays,
  formatDate,
  getRelativeDateString,
  parseDate,
} from "../utils/date";
import L from "leaflet";

type LayerMode = "ndvi" | "weather" | "both";

interface LayerVisibility {
  ndvi: boolean;
  weather: boolean;
}

const localCopy = {
  ru: {
    focus: "Фокус на поле",
    library: "Библиотека полей",
    analytics: "Аналитика",
    field: "Поле",
  },
  kk: {
    focus: "Алқап фокусы",
    library: "Алқап кітапханасы",
    analytics: "Аналитика",
    field: "Алқап",
  },
  en: {
    focus: "Field focus",
    library: "Field library",
    analytics: "Analytics",
    field: "Field",
  },
} as const;

function MapViewportSync({
  currentField,
  mapRef,
}: {
  currentField: ReturnType<typeof useApp>["state"]["currentField"];
  mapRef: React.MutableRefObject<L.Map | null>;
}) {
  const map = useMap();

  useEffect(() => {
    mapRef.current = map;
  }, [map, mapRef]);

  useEffect(() => {
    if (!currentField?.geometry?.[0]?.length) {
      return;
    }

    const polygonPoints = currentField.geometry[0].map(([lng, lat]) =>
      L.latLng(lat, lng)
    );
    const bounds = L.latLngBounds(polygonPoints);

    if (bounds.isValid()) {
      map.fitBounds(bounds, {
        padding: [24, 24],
        maxZoom: 16,
      });
    }
  }, [currentField, map]);

  return null;
}

export function MapView() {
  const { state, dispatch, t } = useApp();
  const text = localCopy[state.language];
  const mapRef = useRef<L.Map | null>(null);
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
  const startDateStr = formatDate(addDays(state.selectedDate, -7));
  const hasField = Boolean(state.currentField);

  const loadNDVIData = useCallback(async () => {
    if (!state.currentField) {
      return;
    }

    setIsLoadingNDVI(true);
    try {
      const response: NDVIResponse = await apiService.getNDVITiles({
        geometry: state.currentField.geometry,
        start_date: startDateStr,
        end_date: selectedDateStr,
      });

      setNdviTileUrl(response.tile_url);
    } catch (unknownError) {
      const message =
        unknownError instanceof Error
          ? unknownError.message
          : t.mapView.errors.ndviLoadError;
      dispatch({
        type: "SET_ERROR",
        payload: `${t.mapView.errors.ndviLoadError}: ${message}`,
      });
      setNdviTileUrl(null);
    } finally {
      setIsLoadingNDVI(false);
    }
  }, [
    dispatch,
    selectedDateStr,
    startDateStr,
    state.currentField,
    t.mapView.errors.ndviLoadError,
  ]);

  const loadWeatherData = useCallback(async () => {
    if (!state.currentField) {
      return;
    }

    setIsLoadingWeather(true);
    try {
      const [lat, lng] = state.currentField.center;
      let response: WeatherResponse;

      if (apiService.shouldUseForecast(state.selectedDate)) {
        response = await apiService.getWeatherForecast({
          lat,
          lon: lng,
          forecast_days: apiService.getForecastDays(state.selectedDate),
        });
      } else {
        response = await apiService.getWeatherData({
          lat,
          lon: lng,
          start_date: startDateStr,
          end_date: selectedDateStr,
        });
      }

      setWeatherData(convertOpenMeteoWeatherData(response));
    } catch (unknownError) {
      const message =
        unknownError instanceof Error
          ? unknownError.message
          : t.mapView.errors.weatherLoadError;
      dispatch({
        type: "SET_ERROR",
        payload: `${t.mapView.errors.weatherLoadError}: ${message}`,
      });
      setWeatherData(null);
    } finally {
      setIsLoadingWeather(false);
    }
  }, [
    dispatch,
    selectedDateStr,
    startDateStr,
    state.currentField,
    state.selectedDate,
    t.mapView.errors.weatherLoadError,
  ]);

  useEffect(() => {
    if (!state.currentField) {
      setNdviTileUrl(null);
      setWeatherData(null);
      dispatch({ type: "SET_ERROR", payload: null });
      return;
    }

    const run = async () => {
      dispatch({ type: "SET_ERROR", payload: null });
      if (layerMode === "ndvi" || layerMode === "both") {
        await loadNDVIData();
      }
      if (layerMode === "weather" || layerMode === "both") {
        await loadWeatherData();
      }
    };

    void run();
  }, [
    dispatch,
    layerMode,
    loadNDVIData,
    loadWeatherData,
    state.currentField,
  ]);

  const navigateDate = (direction: "prev" | "next") => {
    dispatch({
      type: "SET_SELECTED_DATE",
      payload: addDays(state.selectedDate, direction === "next" ? 1 : -1),
    });
  };

  const toggleLayerVisibility = (layer: keyof LayerVisibility) => {
    setLayerVisibility((previous) => ({
      ...previous,
      [layer]: !previous[layer],
    }));
  };

  const currentWeather =
    weatherData?.find((day) => day.date === selectedDateStr) || null;
  const rateLimitInfo = apiService.getRateLimitInfo();
  const showRateWarning = apiService.isRateLimitWarning();

  return (
    <div className="relative flex h-full flex-col pb-24 md:pb-0">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-4 md:px-6 md:py-5">
        <div className="grid gap-3 xl:grid-cols-[1.25fr_1fr]">
          <section className="dd-card rounded-[28px] p-4 md:p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="dd-pill text-xs uppercase tracking-[0.18em]">
                  {text.focus}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-semibold tracking-tight">
                    {state.currentField?.name || t.mapView.emptyState.title}
                  </h2>
                  {state.currentField && (
                    <span className="dd-pill text-xs">{selectedDateStr}</span>
                  )}
                </div>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  {state.currentField
                    ? `${startDateStr} → ${selectedDateStr}`
                    : t.mapView.emptyState.description}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => dispatch({ type: "SET_VIEW", payload: "library" })}
                  className="dd-button-ghost text-sm font-semibold"
                >
                  <FolderKanban className="h-4 w-4" />
                  {text.library}
                </button>
                <button
                  onClick={() => dispatch({ type: "SET_VIEW", payload: "dashboard" })}
                  disabled={!hasField}
                  className="dd-button-secondary text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <BarChart3 className="h-4 w-4" />
                  {text.analytics}
                </button>
              </div>
            </div>
          </section>

          <section className="dd-card rounded-[28px] p-4 md:p-5">
            <div className="grid gap-3 md:grid-cols-[1fr_auto_auto] md:items-center">
              <label className="grid gap-2 text-sm">
                <span className="text-[var(--text-secondary)]">{text.field}</span>
                <select
                  value={state.currentField?.id || ""}
                  onChange={(event) => {
                    const nextField =
                      state.savedFields.find((field) => field.id === event.target.value) ||
                      null;
                    dispatch({ type: "SET_CURRENT_FIELD", payload: nextField });
                  }}
                  className="dd-select"
                >
                  <option value="">{t.mapView.emptyState.title}</option>
                  {state.savedFields.map((field) => (
                    <option key={field.id} value={field.id}>
                      {field.name}
                    </option>
                  ))}
                </select>
              </label>

              <button
                onClick={() => navigateDate("prev")}
                disabled={!hasField}
                className="dd-button-ghost h-12 w-12 p-0 disabled:cursor-not-allowed disabled:opacity-60"
                aria-label="Previous date"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => navigateDate("next")}
                disabled={!hasField}
                className="dd-button-ghost h-12 w-12 p-0 disabled:cursor-not-allowed disabled:opacity-60"
                aria-label="Next date"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        </div>

        <div className="md:hidden">
          <button
            onClick={() => setShowMobileControls((value) => !value)}
            className="dd-card flex w-full items-center justify-between rounded-[24px] px-4 py-3 text-left"
          >
            <span className="text-sm font-medium">{t.navigation.mapControls}</span>
            <ChevronDown
              className={`h-5 w-5 transition-transform ${
                showMobileControls ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        <section
          className={`dd-card rounded-[28px] p-4 ${showMobileControls ? "block" : "hidden md:block"}`}
        >
          <div className="grid gap-4 xl:grid-cols-[auto_auto_1fr_auto] xl:items-center">
            <div className="flex items-center gap-3">
              <Calendar className="h-4 w-4 text-[var(--text-muted)]" />
              <div>
                <div className="text-sm font-medium">
                  {getRelativeDateString(state.selectedDate, t)}
                </div>
                <div className="text-xs text-[var(--text-muted)]">{selectedDateStr}</div>
              </div>
            </div>

            <input
              type="date"
              value={selectedDateStr}
              disabled={!hasField}
              onChange={(event) =>
                dispatch({
                  type: "SET_SELECTED_DATE",
                  payload: parseDate(event.target.value),
                })
              }
              className="dd-input disabled:cursor-not-allowed disabled:opacity-60"
            />

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-[var(--text-secondary)]">
                {t.mapView.layerMode}:
              </span>
              {[
                { mode: "ndvi" as LayerMode, label: t.mapView.ndvi, icon: TrendingUp },
                { mode: "weather" as LayerMode, label: t.mapView.weather, icon: Cloud },
                { mode: "both" as LayerMode, label: t.mapView.both, icon: Layers },
              ].map(({ mode, label, icon: Icon }) => (
                <button
                  key={mode}
                  onClick={() => setLayerMode(mode)}
                  disabled={!hasField}
                  className={`rounded-2xl px-3 py-2 text-sm font-medium transition ${
                    layerMode === mode
                      ? "bg-[var(--surface-brand)] text-[var(--text-primary)]"
                      : "bg-[var(--surface-soft)] text-[var(--text-secondary)]"
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-4 w-4" />
                    {label}
                  </span>
                </button>
              ))}
            </div>

            {layerMode === "both" && (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => toggleLayerVisibility("ndvi")}
                  className="dd-button-ghost px-3 py-2 text-xs font-medium"
                >
                  {layerVisibility.ndvi ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  {t.mapView.ndvi}
                </button>
                <button
                  onClick={() => toggleLayerVisibility("weather")}
                  className="dd-button-ghost px-3 py-2 text-xs font-medium"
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
        </section>

        {showRateWarning && rateLimitInfo && (
          <div className="rounded-[24px] border border-amber-300/25 bg-amber-400/10 px-4 py-3 text-sm">
            {t.dashboard.rateLimitWarning}: {rateLimitInfo.remaining} / {rateLimitInfo.limit}
          </div>
        )}

        {state.error && (
          <div className="rounded-[24px] border border-red-300/20 bg-red-500/10 px-4 py-3 text-sm">
            {state.error}
          </div>
        )}

        {(isLoadingNDVI || isLoadingWeather) && (
          <div className="rounded-[24px] border border-sky-300/20 bg-sky-400/10 px-4 py-3 text-sm">
            {isLoadingNDVI && isLoadingWeather
              ? t.mapView.loading.both
              : isLoadingNDVI
              ? t.mapView.loading.ndvi
              : t.mapView.loading.weather}{" "}
            {startDateStr} - {selectedDateStr}
          </div>
        )}
      </div>

      <div className="relative flex-1">
        <MapContainer
          center={state.currentField ? state.currentField.center : [53.21, 63.62]}
          zoom={state.currentField ? 15 : 10}
          className="h-full w-full"
          zoomControl={false}
        >
          <MapViewportSync currentField={state.currentField} mapRef={mapRef} />

          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            attribution="Esri, DigitalGlobe, GeoEye, Earthstar Geographics, CNES/Airbus DS, USDA, USGS, AeroGRID, IGN, and the GIS User Community"
            zIndex={1}
          />
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
            attribution="Esri"
            zIndex={2}
            opacity={0.8}
          />

          {ndviTileUrl &&
            (layerMode === "ndvi" || (layerMode === "both" && layerVisibility.ndvi)) && (
              <TileLayer
                url={ndviTileUrl}
                opacity={layerMode === "both" ? 0.6 : 0.7}
                attribution="NDVI Data via Google Earth Engine"
                zIndex={3}
              />
            )}

          {state.currentField && (
            <Polygon
              positions={state.currentField.geometry[0].map((coord) => [coord[1], coord[0]])}
              pathOptions={{
                color: "#22c55e",
                weight: 3,
                fillOpacity: 0.08,
              }}
            />
          )}

          {state.currentField &&
            (layerMode === "weather" || (layerMode === "both" && layerVisibility.weather)) &&
            currentWeather && (
              <Marker position={state.currentField.center}>
                <Popup>
                  <div className="p-2">
                    <div className="mb-2 flex items-center gap-2">
                      {currentWeather.weathercode && WeatherCodes[currentWeather.weathercode] ? (
                        <>
                          <span className="text-lg">
                            {WeatherCodes[currentWeather.weathercode].icon}
                          </span>
                          <strong>
                            {WeatherCodes[currentWeather.weathercode].description}
                          </strong>
                        </>
                      ) : (
                        <strong>{t.mapView.weatherInfo.weatherInformation}</strong>
                      )}
                    </div>
                    <div className="space-y-1 text-sm">
                      <div>
                        {t.mapView.weatherInfo.temperature}: {currentWeather.tempMax}°C /{" "}
                        {currentWeather.tempMin}°C
                      </div>
                      <div>
                        {t.mapView.weatherInfo.precipitation}: {currentWeather.precipitation}mm
                      </div>
                      <div>
                        {t.mapView.weatherInfo.windSpeed}: {currentWeather.windSpeed} km/h
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            )}
        </MapContainer>

        {!hasField && (
          <div className="absolute inset-0 z-[1100] flex items-center justify-center bg-slate-950/40 px-4">
            <div className="dd-card-strong w-full max-w-md rounded-[30px] p-6">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-brand)]">
                <MapPinned className="h-6 w-6 text-[var(--accent-strong)]" />
              </div>
              <h3 className="text-xl font-semibold">{t.mapView.emptyState.title}</h3>
              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                {t.mapView.emptyState.description}
              </p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={() => dispatch({ type: "SET_VIEW", payload: "setup" })}
                  className="dd-button-primary text-sm font-medium"
                >
                  {t.mapView.emptyState.primaryAction}
                </button>
                <button
                  onClick={() => dispatch({ type: "SET_VIEW", payload: "library" })}
                  className="dd-button-ghost text-sm font-medium"
                >
                  {text.library}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="absolute right-4 top-4 z-[1000] flex flex-col gap-2 md:hidden">
          <button
            aria-label="Zoom in"
            onClick={() => mapRef.current?.zoomIn()}
            className="dd-button-ghost h-12 w-12 p-0 text-lg font-bold"
          >
            +
          </button>
          <button
            aria-label="Zoom out"
            onClick={() => mapRef.current?.zoomOut()}
            className="dd-button-ghost h-12 w-12 p-0 text-lg font-bold"
          >
            −
          </button>
        </div>

        {currentWeather && (layerMode === "weather" || layerMode === "both") && (
          <div className="pointer-events-none absolute right-4 top-4 z-[1000] hidden max-w-sm rounded-[24px] md:block">
            <div className="dd-card px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl">
                  {currentWeather.weathercode && WeatherCodes[currentWeather.weathercode]
                    ? WeatherCodes[currentWeather.weathercode].icon
                    : "🌤️"}
                </span>
                <div>
                  <div className="text-sm font-semibold">
                    {currentWeather.weathercode && WeatherCodes[currentWeather.weathercode]
                      ? WeatherCodes[currentWeather.weathercode].description
                      : t.mapView.legends.weatherData}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    {currentWeather.tempMax}°C / {currentWeather.tempMin}°C •{" "}
                    {currentWeather.precipitation}mm • {currentWeather.windSpeed} km/h
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {hasField && (
          <div className="pointer-events-none absolute bottom-24 left-4 z-[1000] space-y-2 md:bottom-4">
            {(layerMode === "ndvi" || (layerMode === "both" && layerVisibility.ndvi)) && (
              <div className="dd-card pointer-events-auto max-w-xs rounded-[22px] p-4">
                <h4 className="text-sm font-semibold">{t.mapView.legends.ndviScale}</h4>
                <div className="mt-3 flex items-center gap-2">
                  <div className="h-3 w-20 rounded bg-gradient-to-r from-red-500 via-yellow-500 to-green-500" />
                  <div className="text-xs text-[var(--text-secondary)]">
                    <span>-1.0</span>
                    <span className="mx-4">0</span>
                    <span>1.0</span>
                  </div>
                </div>
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  {t.mapView.legends.dataFrom}: {startDateStr} - {selectedDateStr}
                </p>
              </div>
            )}

            {(layerMode === "weather" || (layerMode === "both" && layerVisibility.weather)) && (
              <div className="dd-card pointer-events-auto max-w-xs rounded-[22px] p-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Cloud className="h-4 w-4" />
                  {t.mapView.legends.weatherData}
                </div>
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  {t.mapView.legends.date}: {selectedDateStr}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
