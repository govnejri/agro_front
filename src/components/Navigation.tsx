import React, { useState } from "react";
import { Sprout, Map, BarChart3, Menu, X } from "lucide-react";
import { useApp } from "../context/AppContext";
import { LanguageSelector } from "./LanguageSelector";

export function Navigation() {
  const { state, dispatch, t } = useApp();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navItems = [
    {
      id: "setup",
      label: t.navigation.fieldSetup,
      icon: Sprout,
      color: "text-green-600",
    },
    {
      id: "map",
      label: t.navigation.mapView,
      icon: Map,
      color: "text-blue-600",
    },
    {
      id: "dashboard",
      label: t.navigation.dashboard,
      icon: BarChart3,
      color: "text-purple-600",
    },
  ] as const;

  const handleNavClick = (viewId: (typeof navItems)[0]["id"]) => {
    dispatch({ type: "SET_VIEW", payload: viewId });
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      {/* Desktop Navigation */}
      <nav className="hidden md:block bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center space-x-2">
            <Sprout className="h-8 w-8 text-green-600" />
            <h1 className="text-xl font-bold text-gray-900">Aigronomist</h1>
          </div>

          <div className="flex items-center space-x-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = state.currentView === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 ${
                    isActive
                      ? "bg-green-50 text-green-700 border border-green-200"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 ${
                      isActive ? "text-green-600" : item.color
                    }`}
                  />
                  <span className="font-medium">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center space-x-4">
            <LanguageSelector />
            {state.currentField && (
              <div className="text-sm text-gray-600">
                {t.navigation.currentField}:{" "}
                <span className="font-medium text-green-600">
                  {state.currentField.name}
                </span>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Mobile Navigation */}
      <nav className="md:hidden bg-white border-b border-gray-200">
        {/* Mobile Header */}
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center space-x-2">
            <Sprout className="h-7 w-7 text-green-600" />
            <h1 className="text-lg font-bold text-gray-900">Aigronomist</h1>
          </div>

          <div className="flex items-center space-x-2">
            <LanguageSelector />
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {isMobileMenuOpen ? (
                <X className="h-6 w-6 text-gray-600" />
              ) : (
                <Menu className="h-6 w-6 text-gray-600" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="border-t border-gray-200 bg-white">
            <div className="px-4 py-2 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = state.currentView === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center space-x-3 px-3 py-3 rounded-lg transition-all duration-200 ${
                      isActive
                        ? "bg-green-50 text-green-700 border border-green-200"
                        : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${
                        isActive ? "text-green-600" : item.color
                      }`}
                    />
                    <span className="font-medium">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {state.currentField && (
              <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
                <div className="text-sm text-gray-600">
                  {t.navigation.currentField}:{" "}
                  <span className="font-medium text-green-600">
                    {state.currentField.name}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Bottom Navigation for Mobile */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 safe-area-pb">
        <div className="flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = state.currentView === item.id;

            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`flex-1 flex flex-col items-center justify-center py-2 px-1 transition-colors min-h-[60px] ${
                  isActive
                    ? "text-green-600 bg-green-50"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <Icon className="h-6 w-6 mb-1" />
                <span className="text-xs font-medium leading-tight text-center">
                  {item.label.split(" ")[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
