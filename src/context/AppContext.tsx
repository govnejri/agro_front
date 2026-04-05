import React, { useEffect, useReducer } from "react";
import { translations } from "../i18n/translations";
import { apiService } from "../services/api";
import { FieldPolygon } from "../types/api";
import { AppAction, AppContext, AppState, initialState } from "./app-context";

const FIELD_STORAGE_KEY = "deepdala-fields";
const THEME_STORAGE_KEY = "deepdala-theme";
const LANGUAGE_STORAGE_KEY = "deepdala-language";
const AUTH_STORAGE_KEY = "deepdala-auth-token";

function getLocalDraftFields(fields: FieldPolygon[]): FieldPolygon[] {
  return fields.filter((field) => !field.user_id);
}

function readStoredFields(): FieldPolygon[] {
  const savedFieldsData = localStorage.getItem(FIELD_STORAGE_KEY);
  if (!savedFieldsData) {
    return [];
  }

  try {
    return getLocalDraftFields(JSON.parse(savedFieldsData) as FieldPolygon[]);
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
        const remoteItems = fields.items;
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
              })
            )
          );
        }

        const finalFields =
          localDrafts.length > 0 ? (await apiService.getFields()).items : remoteItems;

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
    const localDrafts = getLocalDraftFields(state.savedFields);
    if (localDrafts.length > 0) {
      localStorage.setItem(FIELD_STORAGE_KEY, JSON.stringify(localDrafts));
    } else {
      localStorage.removeItem(FIELD_STORAGE_KEY);
    }
  }, [state.savedFields]);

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
