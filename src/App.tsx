import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navigation } from './components/Navigation';
import { FieldSetup } from './components/FieldSetup';
import { MapView } from './components/MapView';
import { Dashboard } from './components/Dashboard';

function AppContent() {
  const { state } = useApp();

  const renderCurrentView = () => {
    switch (state.currentView) {
      case 'setup':
        return <FieldSetup />;
      case 'map':
        return <MapView />;
      case 'dashboard':
        return <Dashboard />;
      default:
        return <FieldSetup />;
    }
  };

  return (
    <div className="h-screen flex flex-col">
      <Navigation />
      <div className="flex-1 overflow-hidden">
        {renderCurrentView()}
      </div>
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;