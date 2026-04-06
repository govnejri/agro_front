import React, { useEffect, useReducer, useState } from "react";
import { translations } from "../i18n/translations";
import { apiService } from "../services/api";
import { FieldCropMetadata, FieldPolygon } from "../types/api";
import { AppAction, AppContext, AppState, initialState } from "./app-context";

const FIELD_STORAGE_KEY = "deepdala-fields";
const FIELD_METADATA_STORAGE_KEY = "deepdala-field-metadata";
const THEME_STORAGE_KEY = "deepdala-theme";
const LANGUAGE_STORAGE_KEY = "deepdala-language";
const AUTH_STORAGE_KEY = "deepdala-auth-token";

interface StoredFieldMetadataIndex {
  byId: Record<string, FieldCropMetadata>;
  bySignature: Record<string, FieldCropMetadata>;
}

function getLocalDraftFields(fields: FieldPolygon[]): FieldPolygon[] {
  return fields.filter((field) => !field.user_id);
}

function hasFieldMetadata(
  metadata: FieldCropMetadata | null | undefined
): metadata is FieldCropMetadata {
  if (!metadata) {
    return false;
  }

  return Boolean(
    metadata.cropType ||
      metadata.customCropName?.trim() ||
      metadata.variety?.trim() ||
      metadata.seasonYear ||
      metadata.seasonLabel?.trim()
  );
}

function buildMetadataFromField(field: FieldPolygon): FieldCropMetadata | null {
  const cropType =
    field.crop_type && ["wheat", "barley", "corn", "sunflower", "canola", "cotton", "rice", "soybean", "other"].includes(field.crop_type)
      ? (field.crop_type as FieldCropMetadata["cropType"])
      : field.crop_type
      ? "other"
      : "";
  const customCropName =
    field.crop_type && cropType === "other" ? field.crop_type : undefined;
  const seasonLabel =
    field.planting_date && field.expected_harvest_date
      ? `${field.planting_date} -> ${field.expected_harvest_date}`
      : undefined;
  const metadata: FieldCropMetadata = {
    cropType,
    customCropName,
    seasonYear: field.season_year ?? null,
    seasonLabel,
  };
  return hasFieldMetadata(metadata) ? metadata : null;
}

function readStoredFieldMetadata(): StoredFieldMetadataIndex {
  const raw = localStorage.getItem(FIELD_METADATA_STORAGE_KEY);
  if (!raw) {
    return { byId: {}, bySignature: {} };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<StoredFieldMetadataIndex>;
    return {
      byId: parsed.byId ?? {},
      bySignature: parsed.bySignature ?? {},
    };
  } catch (error) {
    console.error("Failed to load field metadata:", error);
    return { byId: {}, bySignature: {} };
  }
}

function readStoredFields(): FieldPolygon[] {
  const savedFieldsData = localStorage.getItem(FIELD_STORAGE_KEY);
  if (!savedFieldsData) {
    return [];
  }

  try {
    const fields = getLocalDraftFields(JSON.parse(savedFieldsData) as FieldPolygon[]);
    return mergeFieldMetadata(fields);
  } catch (error) {
    console.error("Failed to load saved fields:", error);
    return [];
  }
}

function fieldSignature(field: FieldPolygon) {
  return JSON.stringify({
    name: field.name.trim().toLowerCase(),
    geometry: field.geometry,
  });
}

function mergeFieldMetadata(fields: FieldPolygon[]): FieldPolygon[] {
  const storedMetadata = readStoredFieldMetadata();
  return fields.map((field) => {
    const storedOrRemoteMetadata =
      storedMetadata.byId[field.id] ?? storedMetadata.bySignature[fieldSignature(field)];
    const metadata = storedOrRemoteMetadata ?? buildMetadataFromField(field);

    if (!hasFieldMetadata(metadata)) {
      return field;
    }

    return {
      ...field,
      cropMetadata: metadata,
    };
  });
}

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "SET_CURRENT_FIELD":
      return { ...state, currentField: action.payload };
    case "SET_FIELDS":
    case "LOAD_SAVED_FIELDS": {
      const nextFields = action.payload;
      const currentField =
        nextFields.find((field) => field.id === state.currentField?.id) ||
        nextFields[0] ||
        null;
      return { ...state, savedFields: nextFields, currentField };
    }
    case "ADD_FIELD": {
      const nextFields = [action.payload, ...state.savedFields];
      return {
        ...state,
        savedFields: nextFields,
        currentField: action.payload,
      };
    }
    case "UPDATE_FIELD": {
      const nextFields = state.savedFields.map((field) =>
        field.id === action.payload.id ? action.payload : field
      );
      return {
        ...state,
        savedFields: nextFields,
        currentField:
          state.currentField?.id === action.payload.id
            ? action.payload
            : state.currentField,
      };
    }
    case "REMOVE_FIELD": {
      const nextFields = state.savedFields.filter((field) => field.id !== action.payload);
      return {
        ...state,
        savedFields: nextFields,
        currentField:
          state.currentField?.id === action.payload ? nextFields[0] || null : state.currentField,
      };
    }
    case "SET_VIEW":
      return { ...state, currentView: action.payload };
    case "SET_SELECTED_DATE":
      return { ...state, selectedDate: action.payload };
    case "SET_LOADING":
      return { ...state, isLoading: action.payload };
    case "SET_ERROR":
      return { ...state, error: action.payload };
    case "SET_LANGUAGE":
      return { ...state, language: action.payload };
    case "SET_THEME":
      return { ...state, theme: action.payload };
    case "SET_AUTH":
      return {
        ...state,
        currentUser: action.payload.user,
        authToken: action.payload.token,
      };
    case "CLEAR_AUTH_WORKSPACE": {
      const localDrafts = getLocalDraftFields(state.savedFields);
      const nextCurrentField =
        state.currentField && !state.currentField.user_id
          ? state.currentField
          : localDrafts[0] || null;
      return {
        ...state,
        currentUser: null,
        authToken: null,
        savedFields: localDrafts,
        currentField: nextCurrentField,
        currentView: "library",
        error: null,
      };
    }
    default:
      return state;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [isStorageHydrated, setIsStorageHydrated] = useState(false);

  useEffect(() => {
    const savedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY) as
      | "ru"
      | "kk"
      | "en";
    if (savedLanguage && ["ru", "kk", "en"].includes(savedLanguage)) {
      dispatch({ type: "SET_LANGUAGE", payload: savedLanguage });
    }

    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) as "light" | "dark";
    if (savedTheme && ["light", "dark"].includes(savedTheme)) {
      dispatch({ type: "SET_THEME", payload: savedTheme });
    }

    const savedToken = localStorage.getItem(AUTH_STORAGE_KEY);
    if (savedToken) {
      apiService.setAuthToken(savedToken);
      dispatch({
        type: "SET_AUTH",
        payload: { user: null, token: savedToken },
      });
    }

    dispatch({ type: "LOAD_SAVED_FIELDS", payload: readStoredFields() });
    setIsStorageHydrated(true);
  }, []);

  useEffect(() => {
    const loadAccount = async () => {
      if (!state.authToken) {
        return;
      }

      apiService.setAuthToken(state.authToken);
      try {
        const [user, fields] = await Promise.all([apiService.me(), apiService.getFields()]);
        const localFields = readStoredFields();
        const remoteItems = mergeFieldMetadata(fields.items);
        const remoteSignatures = new Set(remoteItems.map(fieldSignature));
        const localDrafts = localFields.filter(
          (field) => !field.user_id && !remoteSignatures.has(fieldSignature(field))
        );

        if (localDrafts.length > 0) {
          await Promise.allSettled(
            localDrafts.map((field) =>
              apiService.createField({
                name: field.name,
                geometry: field.geometry,
                center: field.center,
                crop_type: field.crop_type,
                season_year: field.season_year,
                planting_date: field.planting_date,
                expected_harvest_date: field.expected_harvest_date,
              })
            )
          );
        }

        const finalFields =
          localDrafts.length > 0 ? mergeFieldMetadata((await apiService.getFields()).items) : remoteItems;

        dispatch({
          type: "SET_AUTH",
          payload: { user, token: state.authToken },
        });
        dispatch({ type: "SET_FIELDS", payload: finalFields });
      } catch (error) {
        console.warn("Failed to restore auth session", error);
        apiService.setAuthToken(null);
        dispatch({ type: "CLEAR_AUTH_WORKSPACE" });
      }
    };

    void loadAccount();
  }, [state.authToken]);

  useEffect(() => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, state.language);
  }, [state.language]);

  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, state.theme);
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  useEffect(() => {
    if (!isStorageHydrated) {
      return;
    }
    const localDrafts = getLocalDraftFields(state.savedFields);
    if (localDrafts.length > 0) {
      localStorage.setItem(FIELD_STORAGE_KEY, JSON.stringify(localDrafts));
    } else {
      localStorage.removeItem(FIELD_STORAGE_KEY);
    }
  }, [isStorageHydrated, state.savedFields]);

  useEffect(() => {
    if (!isStorageHydrated) {
      return;
    }
    const metadataIndex = state.savedFields.reduce<StoredFieldMetadataIndex>(
      (accumulator, field) => {
        if (!hasFieldMetadata(field.cropMetadata)) {
          return accumulator;
        }

        accumulator.byId[field.id] = field.cropMetadata;
        accumulator.bySignature[fieldSignature(field)] = field.cropMetadata;
        return accumulator;
      },
      { byId: {}, bySignature: {} }
    );

    if (
      Object.keys(metadataIndex.byId).length === 0 &&
      Object.keys(metadataIndex.bySignature).length === 0
    ) {
      localStorage.removeItem(FIELD_METADATA_STORAGE_KEY);
      return;
    }

    localStorage.setItem(FIELD_METADATA_STORAGE_KEY, JSON.stringify(metadataIndex));
  }, [isStorageHydrated, state.savedFields]);

  useEffect(() => {
    if (state.authToken) {
      localStorage.setItem(AUTH_STORAGE_KEY, state.authToken);
      apiService.setAuthToken(state.authToken);
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      apiService.setAuthToken(null);
    }
  }, [state.authToken]);

  const t = translations[state.language];

  return (
    <AppContext.Provider value={{ state, dispatch, t }}>
      {children}
    </AppContext.Provider>
  );
}
