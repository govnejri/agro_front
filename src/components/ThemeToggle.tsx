import React from "react";
import { MoonStar, SunMedium } from "lucide-react";
import { useApp } from "../context/useApp";

const copy = {
  ru: {
    light: "Светлая",
    dark: "Тёмная",
  },
  kk: {
    light: "Жарық",
    dark: "Қараңғы",
  },
  en: {
    light: "Light",
    dark: "Dark",
  },
} as const;

export function ThemeToggle() {
  const { state, dispatch } = useApp();
  const nextTheme = state.theme === "dark" ? "light" : "dark";
  const label = copy[state.language][nextTheme];

  return (
    <button
      onClick={() => dispatch({ type: "SET_THEME", payload: nextTheme })}
      className="dd-button-ghost h-11 min-w-[11rem] justify-between px-3 text-sm"
      aria-label={label}
      title={label}
    >
      <span className="flex items-center gap-2">
        {state.theme === "dark" ? (
          <MoonStar className="h-4 w-4" />
        ) : (
          <SunMedium className="h-4 w-4" />
        )}
        <span>{copy[state.language][state.theme]}</span>
      </span>
      <span className="dd-pill px-2 py-1 text-xs">{label}</span>
    </button>
  );
}
