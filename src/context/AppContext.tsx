import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { FieldPolygon } from '../types/api';

interface AppState {
  currentField: FieldPolygon | null;
  savedFields: FieldPolygon[];
  currentView: 'setup' | 'map' | 'dashboard';
  selectedDate: Date;
  isLoading: boolean;
  error: string | null;
}

type AppAction =
  | { type: 'SET_CURRENT_FIELD'; payload: FieldPolygon | null }
  | { type: 'ADD_FIELD'; payload: FieldPolygon }
  | { type: 'SET_VIEW'; payload: 'setup' | 'map' | 'dashboard' }
  | { type: 'SET_SELECTED_DATE'; payload: Date }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'LOAD_SAVED_FIELDS'; payload: FieldPolygon[] };

const initialState: AppState = {
  currentField: null,
  savedFields: [],
  currentView: 'setup',
  selectedDate: new Date(),
  isLoading: false,
  error: null,
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_CURRENT_FIELD':
      return { ...state, currentField: action.payload };
    case 'ADD_FIELD':
      return { 
        ...state, 
        savedFields: [...state.savedFields, action.payload],
        currentField: action.payload 
      };
    case 'SET_VIEW':
      return { ...state, currentView: action.payload };
    case 'SET_SELECTED_DATE':
      return { ...state, selectedDate: action.payload };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'LOAD_SAVED_FIELDS':
      return { ...state, savedFields: action.payload };
    default:
      return state;
  }
}

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
} | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Load saved fields from localStorage on mount
  useEffect(() => {
    const savedFieldsData = localStorage.getItem('aigronomist-fields');
    if (savedFieldsData) {
      try {
        const fields = JSON.parse(savedFieldsData);
        dispatch({ type: 'LOAD_SAVED_FIELDS', payload: fields });
        
        // Set the most recent field as current
        if (fields.length > 0) {
          const mostRecent = fields.sort((a: FieldPolygon, b: FieldPolygon) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )[0];
          dispatch({ type: 'SET_CURRENT_FIELD', payload: mostRecent });
        }
      } catch (error) {
        console.error('Failed to load saved fields:', error);
      }
    }
  }, []);

  // Save fields to localStorage whenever they change
  useEffect(() => {
    if (state.savedFields.length > 0) {
      localStorage.setItem('aigronomist-fields', JSON.stringify(state.savedFields));
    }
  }, [state.savedFields]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}