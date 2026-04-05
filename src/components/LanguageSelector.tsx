import React from "react";
import { Globe } from "lucide-react";
import { useApp } from "../context/useApp";

export function LanguageSelector() {
  const { state, dispatch } = useApp();

  const languages = [
    { code: "ru" as const, name: "Русский", flag: "🇷🇺" },
    { code: "kk" as const, name: "Қазақша", flag: "🇰🇿" },
    { code: "en" as const, name: "English", flag: "🇺🇸" },
  ];

  return (
    <div className="group relative">
      <button className="dd-button-ghost px-3 py-2 text-sm">
        <Globe className="h-4 w-4" />
        <span className="hidden md:inline">
          {languages.find((lang) => lang.code === state.language)?.name}
        </span>
        <span className="md:hidden">
          {languages.find((lang) => lang.code === state.language)?.flag}
        </span>
      </button>

      <div className="dd-card-strong invisible absolute right-0 top-full z-50 mt-2 min-w-[160px] rounded-2xl py-2 opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100">
        {languages.map((language) => (
          <button
            key={language.code}
            onClick={() =>
              dispatch({ type: "SET_LANGUAGE", payload: language.code })
            }
            className={`flex w-full items-center gap-2 px-4 py-2 text-sm transition ${
              state.language === language.code
                ? "bg-[var(--surface-brand)] text-[var(--text-primary)]"
                : "text-[var(--text-primary)] hover:bg-[var(--surface-soft)]"
            }`}
          >
            <span>{language.flag}</span>
            <span>{language.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
