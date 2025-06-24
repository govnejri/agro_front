import React, { useState, useEffect, useRef } from "react";
import { MapContainer, TileLayer, FeatureGroup } from "react-leaflet";
import { EditControl } from "react-leaflet-draw";
import { Save, SkipForward, Upload, Trash2 } from "lucide-react";
import { useApp } from "../context/AppContext";
import { FieldPolygon } from "../types/api";
import { calculatePolygonCenter, isValidPolygon } from "../utils/geo";
import "leaflet/dist/leaflet.css";
import "leaflet-draw/dist/leaflet.draw.css";

// Fix for Leaflet icons in Vite
import L from "leaflet";

let DefaultIcon = L.divIcon({
  html: `<div class="w-3 h-3 bg-green-500 rounded-full border-2 border-white shadow-lg"></div>`,
  className: "custom-div-icon",
  iconSize: [12, 12],
  iconAnchor: [6, 6],
});

L.Marker.prototype.options.icon = DefaultIcon;

export function FieldSetup() {
  const { state, dispatch, t } = useApp();
  const [drawnPolygon, setDrawnPolygon] = useState<any>(null);
  const [fieldName, setFieldName] = useState("");
  const featureGroupRef = useRef<any>(null);

  const handlePolygonCreated = (e: any) => {
    const { layer } = e;
    setDrawnPolygon(layer);

    // Clear previous polygons
    if (featureGroupRef.current) {
      featureGroupRef.current.clearLayers();
      featureGroupRef.current.addLayer(layer);
    }
  };

  const handleSaveField = () => {
    if (!drawnPolygon || !fieldName.trim()) return;

    const coordinates = drawnPolygon
      .getLatLngs()[0]
      .map((latlng: any) => [latlng.lng, latlng.lat]);

    // Close the polygon
    coordinates.push(coordinates[0]);

    const geometry = [coordinates];

    if (!isValidPolygon(geometry)) {
      dispatch({
        type: "SET_ERROR",
        payload: t.fieldSetup.errors.invalidPolygon,
      });
      return;
    }

    const newField: FieldPolygon = {
      id: Date.now().toString(),
      name: fieldName.trim(),
      geometry,
      center: calculatePolygonCenter(geometry),
      createdAt: new Date().toISOString(),
    };

    dispatch({ type: "ADD_FIELD", payload: newField });
    dispatch({ type: "SET_VIEW", payload: "map" });
    dispatch({ type: "SET_ERROR", payload: null });
  };

  const handleSkip = () => {
    dispatch({ type: "SET_VIEW", payload: "map" });
  };

  const handleUploadGeoJSON = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const geojson = JSON.parse(e.target?.result as string);

        if (geojson.type === "Feature" && geojson.geometry.type === "Polygon") {
          const coordinates = geojson.geometry.coordinates;

          if (isValidPolygon(coordinates)) {
            // Create Leaflet layer from coordinates
            const latLngs = coordinates[0].map((coord: number[]) => [
              coord[1],
              coord[0],
            ]);
            const polygon = L.polygon(latLngs);

            setDrawnPolygon(polygon);

            if (featureGroupRef.current) {
              featureGroupRef.current.clearLayers();
              featureGroupRef.current.addLayer(polygon);
            }

            dispatch({ type: "SET_ERROR", payload: null });
          } else {
            dispatch({
              type: "SET_ERROR",
              payload: t.fieldSetup.errors.invalidGeoJSON,
            });
          }
        } else {
          dispatch({
            type: "SET_ERROR",
            payload: t.fieldSetup.errors.uploadError,
          });
        }
      } catch (error) {
        dispatch({
          type: "SET_ERROR",
          payload: t.fieldSetup.errors.parseError,
        });
      }
    };

    reader.readAsText(file);
  };

  const clearPolygon = () => {
    if (featureGroupRef.current) {
      featureGroupRef.current.clearLayers();
    }
    setDrawnPolygon(null);
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4 md:p-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">
            {t.fieldSetup.title}
          </h2>
          <p className="text-sm md:text-base text-gray-600">
            {t.fieldSetup.subtitle}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1 min-w-0">
            <input
              type="text"
              placeholder={t.fieldSetup.fieldNamePlaceholder}
              value={fieldName}
              onChange={(e) => setFieldName(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 text-base"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 px-3 md:px-4 py-2 bg-blue-50 text-blue-700 rounded-lg cursor-pointer hover:bg-blue-100 transition-colors text-sm md:text-base">
              <Upload className="h-4 w-4" />
              <span className="whitespace-nowrap">
                {t.fieldSetup.uploadGeoJSON}
              </span>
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
                className="flex items-center gap-2 px-3 md:px-4 py-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition-colors text-sm md:text-base"
              >
                <Trash2 className="h-4 w-4" />
                <span className="whitespace-nowrap">{t.fieldSetup.clear}</span>
              </button>
            )}

            <button
              onClick={handleSaveField}
              disabled={!drawnPolygon || !fieldName.trim()}
              className="flex items-center gap-2 px-4 md:px-6 py-2 bg-green-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-green-700 transition-colors text-sm md:text-base"
            >
              <Save className="h-4 w-4" />
              <span className="whitespace-nowrap">
                {t.fieldSetup.saveField}
              </span>
            </button>

            <button
              onClick={handleSkip}
              className="flex items-center gap-2 px-3 md:px-4 py-2 text-gray-600 hover:text-gray-900 transition-colors text-sm md:text-base"
            >
              <SkipForward className="h-4 w-4" />
              <span className="whitespace-nowrap">
                {t.fieldSetup.skipForNow}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {state.error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 max-w-7xl mx-auto w-full">
          <p className="text-red-700 text-sm md:text-base">{state.error}</p>
        </div>
      )}

      {/* Map */}
      <div className="flex-1 relative">
        <MapContainer
          center={[53.21, 63.62]}
          zoom={10}
          className="h-full w-full"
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

      {/* Instructions */}
      <div className="bg-white border-t border-gray-200 p-4 pb-20 md:pb-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-center text-sm text-gray-600 space-y-2 md:space-y-0 md:space-x-6">
            <span className="flex items-center gap-1">
              🖱️ {t.fieldSetup.instructions.draw}
            </span>
            <span className="flex items-center gap-1">
              📁 {t.fieldSetup.instructions.upload}
            </span>
            <span className="flex items-center gap-1">
              ✏️ {t.fieldSetup.instructions.edit}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
