import React from "react";
import { Globe } from "lucide-react";
import { useApp } from "../context/AppContext";

export function LanguageSelector() {
  const { state, dispatch } = useApp();

  const languages = [
    { code: "ru" as const, name: "Русский", flag: "🇷🇺" },
    { code: "kk" as const, name: "Қазақша", flag: "🇰🇿" },
    { code: "en" as const, name: "English", flag: "🇺🇸" },
  ];

  return (
    <div className="relative group">
      <button className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors">
        <Globe className="h-4 w-4" />
        <span className="hidden md:inline">
          {languages.find((lang) => lang.code === state.language)?.name}
        </span>
        <span className="md:hidden">
          {languages.find((lang) => lang.code === state.language)?.flag}
        </span>
      </button>

      <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg py-1 min-w-[140px] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
        {languages.map((language) => (
          <button
            key={language.code}
            onClick={() =>
              dispatch({ type: "SET_LANGUAGE", payload: language.code })
            }
            className={`w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50 transition-colors ${
              state.language === language.code
                ? "bg-green-50 text-green-700"
                : "text-gray-700"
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
