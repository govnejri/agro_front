import React, { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, FeatureGroup, useMap } from "react-leaflet";
import { EditControl } from "react-leaflet-draw";
import {
  ArrowLeft,
  Save,
  SkipForward,
  Upload,
  FolderKanban,
  Trash2,
} from "lucide-react";
import { useApp } from "../context/useApp";
import { apiService } from "../services/api";
import { CropType, FieldPolygon } from "../types/api";
import { calculatePolygonCenter, isValidPolygon } from "../utils/geo";
import "leaflet/dist/leaflet.css";
import "leaflet-draw/dist/leaflet.draw.css";
import L from "leaflet";

const localCopy = {
  ru: {
    title: "Создание и редактирование поля",
    summary:
      "Нарисуйте контур на спутниковой карте или загрузите GeoJSON. После сохранения поле появится в библиотеке и станет доступно на карте, в аналитике и в кабинете.",
    recentFields: "Последние поля",
    library: "Вернуться в библиотеку",
    saving: "Сохраняем поле...",
  },
  kk: {
    title: "Алқап құру және өңдеу",
    summary:
      "Контурды спутниктік картада сызыңыз немесе GeoJSON жүктеңіз. Сақталған соң алқап кітапханаға, картаға, аналитикаға және кабинетке түседі.",
    recentFields: "Соңғы алқаптар",
    library: "Кітапханаға оралу",
    saving: "Алқап сақталуда...",
  },
  en: {
    title: "Create and edit field",
    summary:
      "Draw the boundary on satellite imagery or upload GeoJSON. Once saved, the field appears in your library and becomes available across map, analytics, and account flows.",
    recentFields: "Recent fields",
    library: "Back to field library",
    saving: "Saving field...",
  },
} as const;

const DefaultIcon = L.divIcon({
  html: `<div class="h-3 w-3 rounded-full border-2 border-white bg-green-500 shadow-lg"></div>`,
  className: "custom-div-icon",
  iconSize: [12, 12],
  iconAnchor: [6, 6],
});

L.Marker.prototype.options.icon = DefaultIcon;

function MapSizeSync() {
  const map = useMap();

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      map.invalidateSize();
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [map]);

  return null;
}

export function FieldSetup() {
  const { state, dispatch, t } = useApp();
  const text = localCopy[state.language];
  const [drawnPolygon, setDrawnPolygon] = useState<L.Polygon | null>(null);
  const [fieldName, setFieldName] = useState(state.currentField?.name ?? "");
  const [cropType, setCropType] = useState<CropType | "">(
    (state.currentField?.crop_type as CropType | undefined) ?? ""
  );
  const [seasonYear, setSeasonYear] = useState(
    state.currentField?.season_year?.toString() ?? new Date().getFullYear().toString()
  );
  const [plantingDate, setPlantingDate] = useState(state.currentField?.planting_date ?? "");
  const [expectedHarvestDate, setExpectedHarvestDate] = useState(
    state.currentField?.expected_harvest_date ?? ""
  );
  const [isSaving, setIsSaving] = useState(false);
  const featureGroupRef = useRef<L.FeatureGroup | null>(null);

  const recentFields = useMemo(() => state.savedFields.slice(0, 4), [state.savedFields]);
  const cropOptions = useMemo(
    () => [
      { value: "", label: t.dashboard.fieldInfo.notSpecified },
      { value: "wheat", label: t.fieldSetup.metadata.cropOptions.wheat },
      { value: "barley", label: t.fieldSetup.metadata.cropOptions.barley },
      { value: "corn", label: t.fieldSetup.metadata.cropOptions.corn },
      { value: "sunflower", label: t.fieldSetup.metadata.cropOptions.sunflower },
      { value: "canola", label: t.fieldSetup.metadata.cropOptions.canola },
      { value: "cotton", label: t.fieldSetup.metadata.cropOptions.cotton },
      { value: "rice", label: t.fieldSetup.metadata.cropOptions.rice },
      { value: "soybean", label: t.fieldSetup.metadata.cropOptions.soybean },
      { value: "other", label: t.fieldSetup.metadata.cropOptions.other },
    ],
    [t.dashboard.fieldInfo.notSpecified, t.fieldSetup.metadata.cropOptions]
  );

  useEffect(() => {
    setFieldName(state.currentField?.name ?? "");
    setCropType((state.currentField?.crop_type as CropType | undefined) ?? "");
    setSeasonYear(
      state.currentField?.season_year?.toString() ?? new Date().getFullYear().toString()
    );
    setPlantingDate(state.currentField?.planting_date ?? "");
    setExpectedHarvestDate(state.currentField?.expected_harvest_date ?? "");
  }, [state.currentField]);

  const handlePolygonCreated = (e: { layer: L.Polygon }) => {
    const { layer } = e;
    setDrawnPolygon(layer);

    if (featureGroupRef.current) {
      featureGroupRef.current.clearLayers();
      featureGroupRef.current.addLayer(layer);
    }
  };

  const buildFieldPayload = (): FieldPolygon | null => {
    if (!drawnPolygon || !fieldName.trim()) {
      return null;
    }

    const coordinates = (drawnPolygon.getLatLngs()[0] as L.LatLng[]).map((latlng) => [
      latlng.lng,
      latlng.lat,
    ]);
    coordinates.push(coordinates[0]);

    const geometry = [coordinates];

    if (!isValidPolygon(geometry)) {
      dispatch({
        type: "SET_ERROR",
        payload: t.fieldSetup.errors.invalidPolygon,
      });
      return null;
    }

    const normalizedSeasonYear = Number.parseInt(seasonYear, 10);

    return {
      id: Date.now().toString(),
      name: fieldName.trim(),
      geometry,
      center: calculatePolygonCenter(geometry),
      crop_type: cropType || null,
      season_year: Number.isNaN(normalizedSeasonYear) ? null : normalizedSeasonYear,
      planting_date: plantingDate || null,
      expected_harvest_date: expectedHarvestDate || null,
      cropMetadata: {
        cropType,
        seasonYear: Number.isNaN(normalizedSeasonYear) ? null : normalizedSeasonYear,
        seasonLabel:
          plantingDate && expectedHarvestDate
            ? `${plantingDate} -> ${expectedHarvestDate}`
            : undefined,
      },
      createdAt: new Date().toISOString(),
    };
  };

  const handleSaveField = async () => {
    const nextField = buildFieldPayload();
    if (!nextField) {
      return;
    }

    setIsSaving(true);
    dispatch({ type: "SET_ERROR", payload: null });

    try {
      const savedField =
        state.authToken && state.currentUser
          ? await apiService.createField({
              name: nextField.name,
              geometry: nextField.geometry,
              center: nextField.center,
              crop_type: nextField.crop_type,
              season_year: nextField.season_year,
              planting_date: nextField.planting_date,
              expected_harvest_date: nextField.expected_harvest_date,
            })
          : nextField;

      dispatch({
        type: "ADD_FIELD",
        payload: {
          ...savedField,
          cropMetadata: nextField.cropMetadata,
        },
      });
      dispatch({ type: "SET_VIEW", payload: "library" });
    } catch (unknownError) {
      const message =
        unknownError instanceof Error ? unknownError.message : t.fieldSetup.errors.uploadError;
      dispatch({ type: "SET_ERROR", payload: message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleUploadGeoJSON = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!fieldName.trim()) {
      setFieldName(file.name.replace(/\.(geojson|json)$/i, ""));
    }

    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      try {
        const geojson = JSON.parse(loadEvent.target?.result as string);

        if (geojson.type === "Feature" && geojson.geometry.type === "Polygon") {
          const coordinates = geojson.geometry.coordinates;
          if (!isValidPolygon(coordinates)) {
            dispatch({
              type: "SET_ERROR",
              payload: t.fieldSetup.errors.invalidGeoJSON,
            });
            return;
          }

          const latLngs = coordinates[0].map((coord: number[]) => [coord[1], coord[0]]);
          const polygon = L.polygon(latLngs);
          setDrawnPolygon(polygon);

          if (featureGroupRef.current) {
            featureGroupRef.current.clearLayers();
            featureGroupRef.current.addLayer(polygon);
          }

          dispatch({ type: "SET_ERROR", payload: null });
          return;
        }

        dispatch({
          type: "SET_ERROR",
          payload: t.fieldSetup.errors.uploadError,
        });
      } catch {
        dispatch({
          type: "SET_ERROR",
          payload: t.fieldSetup.errors.parseError,
        });
      }
    };

    reader.readAsText(file);
  };

  const clearPolygon = () => {
    featureGroupRef.current?.clearLayers();
    setDrawnPolygon(null);
  };

  return (
    <div className="h-full overflow-y-auto pb-24 md:pb-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-4 md:px-6 md:py-6">
        <section className="dd-hero rounded-[32px] p-6 md:p-8">
          <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div>
              <div className="dd-pill text-xs uppercase tracking-[0.24em]">
                Field Composer
              </div>
              <h2 className="mt-5 text-3xl font-semibold tracking-tight md:text-5xl">
                {text.title}
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-[var(--text-secondary)] md:text-base">
                {text.summary}
              </p>
            </div>

            <div className="dd-card rounded-[28px] p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                    {text.recentFields}
                  </div>
                  <div className="mt-3 text-3xl font-semibold">{state.savedFields.length}</div>
                </div>
                <button
                  onClick={() => dispatch({ type: "SET_VIEW", payload: "library" })}
                  className="dd-button-ghost text-sm font-semibold"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {text.library}
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
          <div className="space-y-5">
            <div className="dd-card rounded-[28px] p-5">
              <label className="grid gap-2 text-sm">
                <span className="text-[var(--text-secondary)]">
                  {t.fieldSetup.fieldNamePlaceholder}
                </span>
                <input
                  type="text"
                  placeholder={t.fieldSetup.fieldNamePlaceholder}
                  value={fieldName}
                  onChange={(event) => setFieldName(event.target.value)}
                  className="dd-input"
                />
              </label>

              <div className="mt-5 rounded-[24px] border border-[var(--border-color)] bg-[var(--surface-muted)] p-4">
                <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  {t.fieldSetup.cropMetadataTitle}
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm">
                    <span className="text-[var(--text-secondary)]">
                      {t.fieldSetup.metadata.cropType}
                    </span>
                    <select
                      value={cropType}
                      onChange={(event) => setCropType(event.target.value as CropType | "")}
                      className="dd-select"
                    >
                      {cropOptions.map((option) => (
                        <option key={option.value || "empty"} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="grid gap-2 text-sm">
                    <span className="text-[var(--text-secondary)]">
                      {t.fieldSetup.metadata.seasonYear}
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="2020"
                      max="2100"
                      value={seasonYear}
                      onChange={(event) => setSeasonYear(event.target.value)}
                      className="dd-input"
                    />
                  </label>

                  <label className="grid gap-2 text-sm">
                    <span className="text-[var(--text-secondary)]">
                      {t.fieldSetup.metadata.plantingDate}
                    </span>
                    <input
                      type="date"
                      value={plantingDate}
                      onChange={(event) => setPlantingDate(event.target.value)}
                      className="dd-input"
                    />
                  </label>

                  <label className="grid gap-2 text-sm sm:col-span-2">
                    <span className="text-[var(--text-secondary)]">
                      {t.fieldSetup.metadata.harvestDate}
                    </span>
                    <input
                      type="date"
                      value={expectedHarvestDate}
                      onChange={(event) => setExpectedHarvestDate(event.target.value)}
                      className="dd-input"
                    />
                  </label>
                </div>
                <p className="mt-3 text-xs leading-5 text-[var(--text-muted)]">
                  {t.fieldSetup.metadata.helper}
                </p>
              </div>

              <div className="mt-4 grid gap-3">
                <label className="dd-button-secondary cursor-pointer text-sm font-semibold">
                  <Upload className="h-4 w-4" />
                  {t.fieldSetup.uploadGeoJSON}
                  <input
                    type="file"
                    accept=".geojson,.json"
                    onChange={handleUploadGeoJSON}
                    className="hidden"
                  />
                </label>

                {drawnPolygon && (
                  <button
                    onClick={clearPolygon}
                    className="dd-button-danger text-sm font-semibold"
                  >
                    <Trash2 className="h-4 w-4" />
                    {t.fieldSetup.clear}
                  </button>
                )}

                <button
                  onClick={() => void handleSaveField()}
                  disabled={!drawnPolygon || !fieldName.trim() || isSaving}
                  className="dd-button-primary text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {isSaving ? text.saving : t.fieldSetup.saveField}
                </button>

                <button
                  onClick={() => dispatch({ type: "SET_VIEW", payload: "map" })}
                  className="dd-button-ghost text-sm font-semibold"
                >
                  <SkipForward className="h-4 w-4" />
                  {t.fieldSetup.skipForNow}
                </button>
              </div>
            </div>

            <div className="dd-card rounded-[28px] p-5">
              <div className="mb-4 flex items-center gap-2">
                <FolderKanban className="h-5 w-5 text-[var(--accent-strong)]" />
                <h3 className="text-lg font-semibold">{text.recentFields}</h3>
              </div>
              <div className="space-y-3">
                {recentFields.length > 0 ? (
                  recentFields.map((field) => (
                    <button
                      key={field.id}
                      onClick={() => {
                        dispatch({ type: "SET_CURRENT_FIELD", payload: field });
                        dispatch({ type: "SET_VIEW", payload: "library" });
                      }}
                      className="dd-card w-full rounded-[22px] px-4 py-4 text-left transition hover:-translate-y-0.5"
                    >
                      <div className="font-medium">{field.name}</div>
                      <div className="mt-1 text-sm text-[var(--text-muted)]">
                        {field.geometry[0]?.length ?? 0} {t.dashboard.fieldInfo.vertices}
                      </div>
                    </button>
                  ))
                ) : (
                  <p className="text-sm leading-6 text-[var(--text-secondary)]">
                    {t.mapView.emptyState.secondaryHint}
                  </p>
                )}
              </div>
            </div>

            {state.error && (
              <div className="rounded-[24px] border border-red-300/20 bg-red-500/10 px-5 py-4 text-sm">
                {state.error}
              </div>
            )}
          </div>

          <div className="dd-card-strong overflow-hidden rounded-[32px] p-3 md:p-4">
            <div className="h-[65vh] min-h-[420px] overflow-hidden rounded-[26px] bg-[var(--app-bg-accent)]">
              <MapContainer
                center={[53.21, 63.62]}
                zoom={10}
                className="h-full min-h-[420px] w-full"
              >
                <MapSizeSync />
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

                <FeatureGroup ref={featureGroupRef}>
                  <EditControl
                    position="topright"
                    onCreated={handlePolygonCreated}
                    draw={{
                      rectangle: false,
                      circle: false,
                      circlemarker: false,
                      marker: false,
                      polyline: false,
                      polygon: {
                        allowIntersection: false,
                        drawError: {
                          color: "#e1e100",
                          message:
                            "<strong>Error:</strong> Polygon edges cannot cross!",
                        },
                        shapeOptions: {
                          color: "#22c55e",
                          weight: 3,
                          fillOpacity: 0.2,
                        },
                      },
                    }}
                    edit={{
                      edit: {},
                      remove: true,
                    }}
                  />
                </FeatureGroup>
              </MapContainer>
            </div>
          </div>
        </section>

        <section className="dd-card rounded-[28px] p-5">
          <div className="flex flex-col gap-2 text-sm text-[var(--text-secondary)] md:flex-row md:items-center md:justify-center md:gap-6">
            <span>{t.fieldSetup.instructions.draw}</span>
            <span>{t.fieldSetup.instructions.upload}</span>
            <span>{t.fieldSetup.instructions.edit}</span>
          </div>
        </section>
      </div>
    </div>
  );
}
