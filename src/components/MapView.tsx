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
import { NDVIResponse } from "../types/api";
import {
  WeatherCodes,
  WeatherDay,
  convertOpenMeteoWeatherData,
} from "../types/weather";
import {
  addDays,
  clampDateToToday,
  formatDate,
  getRelativeDateString,
  getTodayDateString,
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
    library: "Библиотека полей",
    analytics: "Аналитика",
    field: "Поле",
    workspace: "Карта наблюдений",
    selectedDate: "Выбранная дата",
    browse: "Просмотр по дням",
    weatherOverlayTitle: "Погодное окно",
    weatherOverlayRange: "Период погоды",
    weatherOverlayPrecipitation: "Осадки",
    weatherOverlayWind: "Ветер",
    weatherOverlayTemperature: "Температура",
    weatherOverlaySource: "Источник",
  },
  kk: {
    library: "Алқап кітапханасы",
    analytics: "Аналитика",
    field: "Алқап",
    workspace: "Бақылау картасы",
    selectedDate: "Таңдалған күн",
    browse: "Күндер бойынша қарау",
    weatherOverlayTitle: "Ауа райы терезесі",
    weatherOverlayRange: "Ауа райы кезеңі",
    weatherOverlayPrecipitation: "Жауын",
    weatherOverlayWind: "Жел",
    weatherOverlayTemperature: "Температура",
    weatherOverlaySource: "Дерек көзі",
  },
  en: {
    library: "Field library",
    analytics: "Analytics",
    field: "Field",
    workspace: "Observation map",
    selectedDate: "Selected date",
    browse: "Browse by day",
    weatherOverlayTitle: "Weather window",
    weatherOverlayRange: "Weather range",
    weatherOverlayPrecipitation: "Precipitation",
    weatherOverlayWind: "Wind",
    weatherOverlayTemperature: "Temperature",
    weatherOverlaySource: "Source",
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
    const rafId = window.requestAnimationFrame(() => {
      map.invalidateSize();
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [currentField, map]);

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
  const ndviAbortRef = useRef<AbortController | null>(null);
  const weatherAbortRef = useRef<AbortController | null>(null);
  const ndviRequestRef = useRef(0);
  const weatherRequestRef = useRef(0);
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
  const [debouncedSelectedDate, setDebouncedSelectedDate] = useState(
    clampDateToToday(state.selectedDate)
  );

  const selectedDateStr = formatDate(clampDateToToday(state.selectedDate));
  const requestSelectedDateStr = formatDate(debouncedSelectedDate);
  const startDateStr = formatDate(addDays(debouncedSelectedDate, -7));
  const hasField = Boolean(state.currentField);

  useEffect(() => {
    const normalizedDate = clampDateToToday(state.selectedDate);
    const timer = window.setTimeout(() => {
      setDebouncedSelectedDate(normalizedDate);
    }, 280);

    return () => window.clearTimeout(timer);
  }, [state.selectedDate]);

  const loadNDVIData = useCallback(async () => {
    if (!state.currentField) {
      return;
    }

    ndviAbortRef.current?.abort();
    const controller = new AbortController();
    ndviAbortRef.current = controller;
    const requestId = ++ndviRequestRef.current;

    setIsLoadingNDVI(true);
    try {
      const response: NDVIResponse = await apiService.getNDVITiles({
        geometry: state.currentField.geometry,
        start_date: startDateStr,
        end_date: requestSelectedDateStr,
      }, {
        signal: controller.signal,
      });

      if (requestId === ndviRequestRef.current && !controller.signal.aborted) {
        setNdviTileUrl(response.tile_url);
      }
    } catch (unknownError) {
      if (controller.signal.aborted) {
        return;
      }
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
      if (requestId === ndviRequestRef.current) {
        setIsLoadingNDVI(false);
      }
    }
  }, [
    dispatch,
    requestSelectedDateStr,
    startDateStr,
    state.currentField,
    t.mapView.errors.ndviLoadError,
  ]);

  const loadWeatherData = useCallback(async () => {
    if (!state.currentField) {
      return;
    }

    weatherAbortRef.current?.abort();
    const controller = new AbortController();
    weatherAbortRef.current = controller;
    const requestId = ++weatherRequestRef.current;

    setIsLoadingWeather(true);
    try {
      const [lat, lng] = state.currentField.center;
      const response = await apiService.getWeatherRange({
        lat,
        lon: lng,
        start_date: startDateStr,
        end_date: requestSelectedDateStr,
      }, {
        signal: controller.signal,
      });

      if (requestId === weatherRequestRef.current && !controller.signal.aborted) {
        setWeatherData(convertOpenMeteoWeatherData(response));
      }
    } catch (unknownError) {
      if (controller.signal.aborted) {
        return;
      }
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
      if (requestId === weatherRequestRef.current) {
        setIsLoadingWeather(false);
      }
    }
  }, [
    dispatch,
    requestSelectedDateStr,
    startDateStr,
    state.currentField,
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
      if (layerMode === "both") {
        await Promise.all([loadNDVIData(), loadWeatherData()]);
        return;
      }
      if (layerMode === "ndvi") {
        await loadNDVIData();
      }
      if (layerMode === "weather") {
        await loadWeatherData();
      }
    };

    void run();

    return () => {
      ndviAbortRef.current?.abort();
      weatherAbortRef.current?.abort();
    };
  }, [
    dispatch,
    layerMode,
    loadNDVIData,
    loadWeatherData,
    state.currentField,
  ]);

  const navigateDate = (direction: "prev" | "next") => {
    const nextDate = clampDateToToday(
      addDays(state.selectedDate, direction === "next" ? 1 : -1)
    );
    dispatch({
      type: "SET_SELECTED_DATE",
      payload: nextDate,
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
    <div className="relative flex h-full flex-col overflow-hidden pb-24 md:pb-0">
      <div className="relative flex-1 bg-[var(--app-bg-accent)]">
        <MapContainer
          center={state.currentField ? state.currentField.center : [53.21, 63.62]}
          zoom={state.currentField ? 15 : 10}
          className="h-[calc(100svh-7rem)] min-h-[36rem] w-full md:h-[calc(100svh-5.5rem)]"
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

        <div className="pointer-events-none absolute inset-0 z-[1050]">
          <div className="absolute left-4 top-4 hidden w-[22rem] max-w-[calc(100vw-2rem)] md:block">
            <section className="dd-card-strong pointer-events-auto rounded-[30px] px-4 py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="dd-pill text-[11px] uppercase tracking-[0.18em]">
                    {text.workspace}
                  </div>
                  <h2 className="mt-3 truncate text-2xl font-semibold tracking-tight">
                    {state.currentField?.name || t.mapView.emptyState.title}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                    {hasField
                      ? `${startDateStr} → ${selectedDateStr}`
                      : t.mapView.emptyState.description}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => dispatch({ type: "SET_VIEW", payload: "library" })}
                    className="dd-button-ghost h-11 w-11 p-0"
                    title={text.library}
                    aria-label={text.library}
                  >
                    <FolderKanban className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => dispatch({ type: "SET_VIEW", payload: "dashboard" })}
                    disabled={!hasField}
                    className="dd-button-secondary h-11 w-11 p-0 disabled:cursor-not-allowed disabled:opacity-60"
                    title={text.analytics}
                    aria-label={text.analytics}
                  >
                    <BarChart3 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 space-y-4 border-t border-[var(--border-color)] pt-4">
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

                <div className="grid gap-2 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[var(--text-secondary)]">{text.selectedDate}</span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {getRelativeDateString(state.selectedDate, t)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => navigateDate("prev")}
                      disabled={!hasField}
                      className="dd-button-ghost h-11 w-11 shrink-0 p-0 disabled:cursor-not-allowed disabled:opacity-60"
                      aria-label="Previous date"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <input
                      type="date"
                      value={selectedDateStr}
                      max={getTodayDateString()}
                      disabled={!hasField}
                      onChange={(event) =>
                        dispatch({
                          type: "SET_SELECTED_DATE",
                          payload: clampDateToToday(parseDate(event.target.value)),
                        })
                      }
                      className="dd-input min-w-0 disabled:cursor-not-allowed disabled:opacity-60"
                    />
                    <button
                      onClick={() => navigateDate("next")}
                      disabled={!hasField}
                      className="dd-button-ghost h-11 w-11 shrink-0 p-0 disabled:cursor-not-allowed disabled:opacity-60"
                      aria-label="Next date"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>
                      {text.browse}: {selectedDateStr}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-sm text-[var(--text-secondary)]">{t.mapView.layerMode}</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { mode: "ndvi" as LayerMode, label: t.mapView.ndvi, icon: TrendingUp },
                      { mode: "weather" as LayerMode, label: t.mapView.weather, icon: Cloud },
                      { mode: "both" as LayerMode, label: t.mapView.both, icon: Layers },
                    ].map(({ mode, label, icon: Icon }) => (
                      <button
                        key={mode}
                        onClick={() => setLayerMode(mode)}
                        disabled={!hasField}
                        className={`rounded-2xl px-3 py-3 text-xs font-medium transition ${
                          layerMode === mode
                            ? "bg-[var(--surface-brand)] text-[var(--text-primary)]"
                            : "bg-[var(--surface-soft)] text-[var(--text-secondary)]"
                        } disabled:cursor-not-allowed disabled:opacity-60`}
                      >
                        <span className="flex flex-col items-center gap-1">
                          <Icon className="h-4 w-4" />
                          {label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {layerMode === "both" && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => toggleLayerVisibility("ndvi")}
                      className="dd-button-ghost justify-center px-3 py-2 text-xs font-medium"
                    >
                      {layerVisibility.ndvi ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      {t.mapView.ndvi}
                    </button>
                    <button
                      onClick={() => toggleLayerVisibility("weather")}
                      className="dd-button-ghost justify-center px-3 py-2 text-xs font-medium"
                    >
                      {layerVisibility.weather ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      {t.mapView.weather}
                    </button>
                  </div>
                )}

                {(showRateWarning || state.error || isLoadingNDVI || isLoadingWeather) && (
                  <div className="space-y-2 border-t border-[var(--border-color)] pt-4">
                    {showRateWarning && rateLimitInfo && (
                      <div className="rounded-[20px] border border-amber-300/25 bg-amber-400/10 px-3 py-2 text-xs">
                        {t.dashboard.rateLimitWarning}: {rateLimitInfo.remaining} / {rateLimitInfo.limit}
                      </div>
                    )}
                    {state.error && (
                      <div className="rounded-[20px] border border-red-300/20 bg-red-500/10 px-3 py-2 text-xs">
                        {state.error}
                      </div>
                    )}
                    {(isLoadingNDVI || isLoadingWeather) && (
                      <div className="rounded-[20px] border border-sky-300/20 bg-sky-400/10 px-3 py-2 text-xs">
                        {isLoadingNDVI && isLoadingWeather
                          ? t.mapView.loading.both
                          : isLoadingNDVI
                          ? t.mapView.loading.ndvi
                          : t.mapView.loading.weather}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>
          </div>

          <div className="absolute inset-x-4 bottom-24 md:hidden">
            <div className="flex flex-col gap-2">
              <button
                onClick={() => setShowMobileControls((value) => !value)}
                className="dd-card-strong pointer-events-auto flex w-full items-center justify-between rounded-[24px] px-4 py-3 text-left"
              >
                <div className="min-w-0">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                    {text.workspace}
                  </div>
                  <div className="mt-1 truncate text-sm font-semibold">
                    {state.currentField?.name || t.mapView.emptyState.title}
                  </div>
                </div>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 transition-transform ${
                    showMobileControls ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showMobileControls && (
                <section className="dd-card-strong pointer-events-auto rounded-[26px] px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                        {text.selectedDate}
                      </div>
                      <div className="mt-1 text-sm font-semibold">
                        {getRelativeDateString(state.selectedDate, t)}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => dispatch({ type: "SET_VIEW", payload: "library" })}
                        className="dd-button-ghost h-10 w-10 p-0"
                        aria-label={text.library}
                      >
                        <FolderKanban className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => dispatch({ type: "SET_VIEW", payload: "dashboard" })}
                        disabled={!hasField}
                        className="dd-button-secondary h-10 w-10 p-0 disabled:cursor-not-allowed disabled:opacity-60"
                        aria-label={text.analytics}
                      >
                        <BarChart3 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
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

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => navigateDate("prev")}
                        disabled={!hasField}
                        className="dd-button-ghost h-11 w-11 shrink-0 p-0 disabled:cursor-not-allowed disabled:opacity-60"
                        aria-label="Previous date"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <input
                        type="date"
                        value={selectedDateStr}
                        max={getTodayDateString()}
                        disabled={!hasField}
                        onChange={(event) =>
                          dispatch({
                            type: "SET_SELECTED_DATE",
                            payload: clampDateToToday(parseDate(event.target.value)),
                          })
                        }
                        className="dd-input min-w-0 disabled:cursor-not-allowed disabled:opacity-60"
                      />
                      <button
                        onClick={() => navigateDate("next")}
                        disabled={!hasField}
                        className="dd-button-ghost h-11 w-11 shrink-0 p-0 disabled:cursor-not-allowed disabled:opacity-60"
                        aria-label="Next date"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { mode: "ndvi" as LayerMode, label: t.mapView.ndvi, icon: TrendingUp },
                        { mode: "weather" as LayerMode, label: t.mapView.weather, icon: Cloud },
                        { mode: "both" as LayerMode, label: t.mapView.both, icon: Layers },
                      ].map(({ mode, label, icon: Icon }) => (
                        <button
                          key={mode}
                          onClick={() => setLayerMode(mode)}
                          disabled={!hasField}
                          className={`rounded-2xl px-2 py-3 text-xs font-medium transition ${
                            layerMode === mode
                              ? "bg-[var(--surface-brand)] text-[var(--text-primary)]"
                              : "bg-[var(--surface-soft)] text-[var(--text-secondary)]"
                          } disabled:cursor-not-allowed disabled:opacity-60`}
                        >
                          <span className="flex flex-col items-center gap-1">
                            <Icon className="h-4 w-4" />
                            {label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>

        {!hasField && (
          <div className="absolute inset-0 z-[1100] flex items-center justify-center bg-black/35 px-4">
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
          <div className="pointer-events-none absolute bottom-4 right-4 z-[1000] hidden w-[20rem] rounded-[26px] md:block">
            <div className="dd-card overflow-hidden px-4 py-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                    {text.weatherOverlayTitle}
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <span className="text-3xl">
                      {currentWeather.weathercode && WeatherCodes[currentWeather.weathercode]
                        ? WeatherCodes[currentWeather.weathercode].icon
                        : "🌤️"}
                    </span>
                    <div>
                      <div className="text-base font-semibold">
                        {currentWeather.weathercode && WeatherCodes[currentWeather.weathercode]
                          ? WeatherCodes[currentWeather.weathercode].description
                          : t.mapView.legends.weatherData}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">{requestSelectedDateStr}</div>
                    </div>
                  </div>
                </div>
                <div className="rounded-full bg-[var(--surface-soft)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
                  {layerMode === "both" ? t.mapView.both : t.mapView.weather}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="rounded-[18px] bg-[var(--surface-soft)] px-3 py-3">
                  <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    {text.weatherOverlayTemperature}
                  </div>
                  <div className="mt-2 text-sm font-semibold">
                    {currentWeather.tempMax}° / {currentWeather.tempMin}°
                  </div>
                </div>
                <div className="rounded-[18px] bg-[var(--surface-soft)] px-3 py-3">
                  <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    {text.weatherOverlayPrecipitation}
                  </div>
                  <div className="mt-2 text-sm font-semibold">{currentWeather.precipitation} mm</div>
                </div>
                <div className="rounded-[18px] bg-[var(--surface-soft)] px-3 py-3">
                  <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    {text.weatherOverlayWind}
                  </div>
                  <div className="mt-2 text-sm font-semibold">{currentWeather.windSpeed} km/h</div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>{text.weatherOverlayRange}</span>
                <span>
                  {startDateStr} - {requestSelectedDateStr}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>{text.weatherOverlaySource}</span>
                <span>Open-Meteo</span>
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
                  {t.mapView.legends.dataFrom}: {startDateStr} - {requestSelectedDateStr}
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
                  {t.mapView.legends.date}: {requestSelectedDateStr}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
