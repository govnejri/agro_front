import React, { Suspense, lazy } from "react";
import { AppProvider } from "./context/AppContext";
import { useApp } from "./context/useApp";
import { Navigation } from "./components/Navigation";

const AccountPanel = lazy(() =>
  import("./components/AccountPanel").then((module) => ({
    default: module.AccountPanel,
  }))
);
const AdminPanel = lazy(() =>
  import("./components/AdminPanel").then((module) => ({
    default: module.AdminPanel,
  }))
);
const Dashboard = lazy(() =>
  import("./components/Dashboard").then((module) => ({
    default: module.Dashboard,
  }))
);
const FieldLibrary = lazy(() =>
  import("./components/FieldLibrary").then((module) => ({
    default: module.FieldLibrary,
  }))
);
const FieldSetup = lazy(() =>
  import("./components/FieldSetup").then((module) => ({
    default: module.FieldSetup,
  }))
);
const MapView = lazy(() =>
  import("./components/MapView").then((module) => ({
    default: module.MapView,
  }))
);

function AppFallback() {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="dd-card rounded-[28px] px-6 py-5 text-sm text-[var(--text-secondary)]">
        Loading workspace...
      </div>
    </div>
  );
}

function AppContent() {
  const { state } = useApp();

  const renderCurrentView = () => {
    switch (state.currentView) {
      case "setup":
        return <FieldSetup />;
      case "library":
        return <FieldLibrary />;
      case "map":
        return <MapView />;
      case "dashboard":
        return <Dashboard />;
      case "account":
        return <AccountPanel />;
      case "admin":
        return <AdminPanel />;
      default:
        return <FieldLibrary />;
    }
  };

  return (
    <div className="dd-shell relative flex min-h-screen min-h-[100dvh] flex-col overflow-hidden">
      <Navigation />
      <main className="relative z-10 flex-1 overflow-hidden">
        <Suspense fallback={<AppFallback />}>{renderCurrentView()}</Suspense>
      </main>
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
