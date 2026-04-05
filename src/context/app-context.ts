import { createContext } from "react";
import { AppView, FieldPolygon, ThemeMode, User } from "../types/api";
import { Translation } from "../i18n/translations";

export interface AppState {
  currentField: FieldPolygon | null;
  savedFields: FieldPolygon[];
  currentView: AppView;
  selectedDate: Date;
  isLoading: boolean;
  error: string | null;
  language: "ru" | "kk" | "en";
  theme: ThemeMode;
  currentUser: User | null;
  authToken: string | null;
}

export type AppAction =
  | { type: "SET_CURRENT_FIELD"; payload: FieldPolygon | null }
  | { type: "SET_FIELDS"; payload: FieldPolygon[] }
  | { type: "ADD_FIELD"; payload: FieldPolygon }
  | { type: "UPDATE_FIELD"; payload: FieldPolygon }
  | { type: "REMOVE_FIELD"; payload: string }
  | { type: "SET_VIEW"; payload: AppView }
  | { type: "SET_SELECTED_DATE"; payload: Date }
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_ERROR"; payload: string | null }
  | { type: "LOAD_SAVED_FIELDS"; payload: FieldPolygon[] }
  | { type: "SET_LANGUAGE"; payload: "ru" | "kk" | "en" }
  | { type: "SET_THEME"; payload: ThemeMode }
  | { type: "SET_AUTH"; payload: { user: User | null; token: string | null } }
  | { type: "CLEAR_AUTH_WORKSPACE" };

export const initialState: AppState = {
  currentField: null,
  savedFields: [],
  currentView: "library",
  selectedDate: new Date(),
  isLoading: false,
  error: null,
  language: "ru",
  theme: "dark",
  currentUser: null,
  authToken: null,
};

export const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  t: Translation;
} | null>(null);
