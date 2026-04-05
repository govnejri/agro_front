import React, { useState } from "react";
import {
  BookMarked,
  LayoutDashboard,
  Map,
  Menu,
  Shield,
  Sprout,
  UserRound,
  X,
} from "lucide-react";
import { useApp } from "../context/useApp";
import { LanguageSelector } from "./LanguageSelector";
import { ThemeToggle } from "./ThemeToggle";

const copy = {
  ru: {
    library: "Поля",
    account: "Кабинет",
    admin: "Админка",
    workspace: "Управление агроданными",
  },
  kk: {
    library: "Алқаптар",
    account: "Кабинет",
    admin: "Админка",
    workspace: "Агродеректер workspace",
  },
  en: {
    library: "Fields",
    account: "Account",
    admin: "Admin",
    workspace: "Agronomic operations",
  },
} as const;

export function Navigation() {
  const { state, dispatch, t } = useApp();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const text = copy[state.language];

  const navItems = [
    {
      id: "library",
      label: text.library,
      icon: BookMarked,
      accent: "from-emerald-300 to-lime-200",
    },
    {
      id: "setup",
      label: t.navigation.fieldSetup,
      icon: Sprout,
      accent: "from-green-300 to-emerald-200",
    },
    {
      id: "map",
      label: t.navigation.mapView,
      icon: Map,
      accent: "from-sky-300 to-cyan-200",
    },
    {
      id: "dashboard",
      label: t.navigation.dashboard,
      icon: LayoutDashboard,
      accent: "from-amber-300 to-orange-200",
    },
    {
      id: "account",
      label: text.account,
      icon: UserRound,
      accent: "from-violet-300 to-fuchsia-200",
    },
  ] as const;

  const adminItem =
    state.currentUser?.role === "admin"
      ? {
          id: "admin" as const,
          label: text.admin,
          icon: Shield,
          accent: "from-rose-300 to-pink-200",
        }
      : null;

  const handleNavClick = (viewId: (typeof navItems)[0]["id"]) => {
    dispatch({ type: "SET_VIEW", payload: viewId });
    setIsMobileMenuOpen(false);
  };

  const mobileDockItems = [navItems[0], navItems[1], navItems[2], navItems[3]] as const;
  const mobileMenuItems = [navItems[4], ...(adminItem ? [adminItem] : [])];

  return (
    <>
      <nav className="sticky top-0 z-20 border-b border-[var(--border-color)] bg-[var(--surface-strong)] px-3 py-2 backdrop-blur-xl md:px-4 md:py-3">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[var(--border-color)] bg-[var(--surface-brand)] md:h-10 md:w-10">
              <Sprout className="h-4 w-4 text-[var(--accent-strong)] md:h-5 md:w-5" />
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight md:text-lg">DeepDala</h1>
              <p className="hidden text-[11px] uppercase tracking-[0.22em] text-[var(--text-muted)] sm:block">
                {text.workspace}
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = state.currentView === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`flex items-center gap-2 rounded-2xl px-3 py-2 text-sm font-medium transition-all duration-300 ${
                    active
                      ? "border border-[var(--border-color)] bg-[var(--surface-soft)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--surface-soft)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br ${item.accent} text-slate-950`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}

            {adminItem && (
              <button
                onClick={() => {
                  dispatch({ type: "SET_VIEW", payload: "admin" });
                  setIsMobileMenuOpen(false);
                }}
                className={`flex items-center gap-2 rounded-2xl px-3 py-2 text-sm font-medium transition-all duration-300 ${
                  state.currentView === "admin"
                    ? "border border-[var(--border-color)] bg-[var(--surface-soft)] text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-soft)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br ${adminItem.accent} text-slate-950`}
                >
                  <adminItem.icon className="h-4 w-4" />
                </span>
                <span>{adminItem.label}</span>
              </button>
            )}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            {state.currentField && (
              <div className="dd-pill max-w-[18rem] truncate text-sm">
                {t.navigation.currentField}:{" "}
                <span className="font-medium text-[var(--text-primary)]">{state.currentField.name}</span>
              </div>
            )}
            <ThemeToggle />
            <LanguageSelector />
          </div>

          <div className="flex items-center gap-2 md:hidden">
            {state.currentField && (
              <div className="dd-pill max-w-[11rem] truncate px-3 py-2 text-xs">
                {state.currentField.name}
              </div>
            )}
            <ThemeToggle />
            <button
              onClick={() => setIsMobileMenuOpen((value) => !value)}
              className="dd-button-ghost h-10 w-10 p-0"
              aria-expanded={isMobileMenuOpen}
              aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="mx-auto mt-3 max-w-7xl md:hidden">
            <div className="dd-card-strong rounded-[24px] p-3 shadow-2xl">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">
                  Workspace
                </div>
                <LanguageSelector />
              </div>

              <div className="space-y-2">
                {mobileMenuItems.map((item) => {
                const Icon = item.icon;
                const active = state.currentView === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      dispatch({ type: "SET_VIEW", payload: item.id });
                      setIsMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${
                      active
                        ? "bg-[var(--surface-soft)] text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-soft)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${item.accent} text-slate-950`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-medium">{item.label}</span>
                  </button>
                );
              })}
              </div>

              {state.currentField && (
                <div className="mt-3 dd-pill max-w-full truncate text-sm">
                  {t.navigation.currentField}:{" "}
                  <span className="font-medium text-[var(--text-primary)]">
                    {state.currentField.name}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>

      <div className="safe-area-pb fixed bottom-3 left-3 right-3 z-30 md:hidden">
        <div className="dd-card-strong mx-auto max-w-lg rounded-[28px] p-2 backdrop-blur-2xl">
          <div className="grid grid-cols-4 gap-2">
            {mobileDockItems.map((item) => {
              const Icon = item.icon;
              const active = state.currentView === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    dispatch({ type: "SET_VIEW", payload: item.id });
                    setIsMobileMenuOpen(false);
                  }}
                  className={`flex flex-col items-center justify-center rounded-2xl px-2 py-2 transition ${
                    active
                      ? "bg-[var(--surface-soft)] text-[var(--text-primary)]"
                      : "text-[var(--text-muted)]"
                  }`}
                >
                  <span
                    className={`mb-1 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${item.accent} text-slate-950`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-[11px] font-medium leading-tight">
                    {item.label.split(" ")[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
