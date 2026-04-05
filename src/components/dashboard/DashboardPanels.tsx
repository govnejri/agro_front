import React from "react";
import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  ChevronDown,
  Cloud,
  Download,
  Leaf,
  MapPinned,
  Radar,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Translation } from "../../i18n/translations";
import { FieldPolygon, MultiIndexResponse, ZoneStat } from "../../types/api";
import type { WeatherDay } from "../../types/weather";
import { WeatherCodes } from "../../types/weather";
import { parseDate } from "../../utils/date";

export interface NDVIAnalysis {
  averageNDVI: number;
  minNDVI: number;
  maxNDVI: number;
  stdNDVI: number;
  vegetationHealth: "excellent" | "good" | "fair" | "poor" | "critical";
  healthColor: string;
  healthIcon: string;
  trend: "improving" | "stable" | "declining";
  trendIcon: string;
  trendColor: string;
  recommendations: string[];
}

export interface NDVIHistoryPoint {
  date: string;
  stats?: {
    mean: number | null;
    min: number | null;
    max: number | null;
    std: number | null;
  };
  analysis?: NDVIAnalysis;
}

export interface WeatherStats {
  avgTempMax: number;
  avgTempMin: number;
  totalPrecipitation: number;
  avgWindSpeed: number;
  dominantWeather: {
    icon: string;
    description: string;
  } | null;
}

export interface AlertItem {
  id: string;
  severity: "high" | "medium" | "positive";
  title: string;
  description: string;
  value?: string;
}

export interface CropCalendarItem {
  id: string;
  title: string;
  months: string;
  note: string;
  status: "completed" | "current" | "upcoming";
}

export interface FieldBenchmark {
  id: string;
  name: string;
  mean: number;
  rank: number;
  isCurrent: boolean;
}

export interface ComparisonInsight {
  baselineMean: number;
  comparisonMean: number;
  deltaMean: number;
  changePercent: number | null;
  classification: "improving" | "declining" | "stable";
  tileUrl?: string;
}

const copyByLanguage = {
  ru: {
    dashboardPulse: "Пульс поля",
    liveAnalysis: "Живой агрономический обзор по выбранному диапазону.",
    allSystemsNominal: "Ключевые зоны и индексный профиль готовы для решения.",
    alerts: "Алерты",
    zoneMap: "Зональная структура",
    trendStory: "Тренд и динамика",
    multiIndex: "Пакет индексов",
    operations: "Операционный слой",
    cropCalendar: "Календарь сезона",
    benchmarks: "Сравнение полей",
    noData: "Запустите анализ, чтобы увидеть детальную аналитику поля.",
    exportReport: "Экспорт отчёта",
    generatedPdf: "PDF-отчёт",
    areaCoverage: "Площадь покрытия",
    zoneMix: "Распределение зон",
    fieldUniformity: "Однородность поля",
    chartHeadline: "NDVI-пульс по временной оси",
    chartSubline: "Линия показывает среднее значение, заливка — минимумы и максимумы.",
    baseline: "Базовый период",
    comparison: "Текущий период",
    delta: "Изменение",
    tileLayerReady: "Слой изменений готов",
    conditions: "Погодные условия",
    fieldContext: "Контекст поля",
    currentLeader: "Текущее поле",
    otherFields: "Другие сохранённые поля",
    copyReady: "Слой можно использовать в карте",
    activeStage: "Текущий этап",
    finished: "Завершено",
    upcoming: "Далее",
  },
  kk: {
    dashboardPulse: "Алқап пульсі",
    liveAnalysis: "Таңдалған кезең бойынша жедел агрономиялық шолу.",
    allSystemsNominal: "Негізгі аймақтар мен индекстер шешім қабылдауға дайын.",
    alerts: "Ескертулер",
    zoneMap: "Аймақтық құрылым",
    trendStory: "Тренд пен динамика",
    multiIndex: "Индекстер пакеті",
    operations: "Операциялық қабат",
    cropCalendar: "Маусым күнтізбесі",
    benchmarks: "Егістіктерді салыстыру",
    noData: "Толық аналитиканы көру үшін талдауды іске қосыңыз.",
    exportReport: "Есепті экспорттау",
    generatedPdf: "PDF есеп",
    areaCoverage: "Қамту аумағы",
    zoneMix: "Аймақ үлесі",
    fieldUniformity: "Алқап біркелкілігі",
    chartHeadline: "Уақыт бойынша NDVI импульсі",
    chartSubline: "Сызық орташа мәнді, ал аймақ минимум мен максимумды көрсетеді.",
    baseline: "Базалық кезең",
    comparison: "Ағымдағы кезең",
    delta: "Өзгеріс",
    tileLayerReady: "Өзгеріс қабаты дайын",
    conditions: "Ауа райы жағдайы",
    fieldContext: "Алқап контексті",
    currentLeader: "Ағымдағы алқап",
    otherFields: "Басқа сақталған алқаптар",
    copyReady: "Қабатты картада қолдануға болады",
    activeStage: "Белсенді кезең",
    finished: "Аяқталды",
    upcoming: "Келесі",
  },
  en: {
    dashboardPulse: "Field Pulse",
    liveAnalysis: "Live agronomic overview for the selected analysis window.",
    allSystemsNominal: "Key zones and index profile are ready for decisions.",
    alerts: "Alerts",
    zoneMap: "Zone structure",
    trendStory: "Trend and momentum",
    multiIndex: "Index bundle",
    operations: "Operations layer",
    cropCalendar: "Season calendar",
    benchmarks: "Field comparison",
    noData: "Run the analysis to unlock the full field intelligence view.",
    exportReport: "Export report",
    generatedPdf: "PDF report",
    areaCoverage: "Area coverage",
    zoneMix: "Zone mix",
    fieldUniformity: "Field uniformity",
    chartHeadline: "NDVI pulse across the timeline",
    chartSubline: "The line shows the mean while the fill captures min and max swings.",
    baseline: "Baseline window",
    comparison: "Current window",
    delta: "Change",
    tileLayerReady: "Change layer ready",
    conditions: "Weather conditions",
    fieldContext: "Field context",
    currentLeader: "Current field",
    otherFields: "Other saved fields",
    copyReady: "Layer ready for map usage",
    activeStage: "Active stage",
    finished: "Completed",
    upcoming: "Upcoming",
  },
} as const;

const motionVariant = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

function formatShortDate(date: string, locale: string) {
  return parseDate(date).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
  });
}

function formatNumber(value: number | null | undefined, digits = 2) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }

  return value.toFixed(digits);
}

function severityClasses(severity: AlertItem["severity"]) {
  if (severity === "high") {
    return "border-red-400/50 bg-red-500/10 text-red-100";
  }
  if (severity === "medium") {
    return "border-amber-400/50 bg-amber-400/10 text-amber-50";
  }
  return "border-emerald-400/50 bg-emerald-400/10 text-emerald-50";
}

function stageClasses(status: CropCalendarItem["status"]) {
  if (status === "current") {
    return "border-emerald-300/60 bg-emerald-400/15 text-emerald-50";
  }
  if (status === "completed") {
    return "border-slate-500/50 bg-slate-700/40 text-slate-200";
  }
  return "border-sky-400/40 bg-sky-500/10 text-sky-50";
}

function sectionCard(extraClassName?: string) {
  return `dd-dashboard-card rounded-[28px] p-5 ${extraClassName ?? ""}`;
}

export function DashboardModeSelector({
  t,
  selectedMode,
  onSelectMode,
}: {
  t: Translation;
  selectedMode: "current" | "trend" | "comparison";
  onSelectMode: (mode: "current" | "trend" | "comparison") => void;
}) {
  const items = [
    { mode: "current" as const, label: t.dashboard.current, icon: Radar },
    { mode: "trend" as const, label: t.dashboard.trendTab, icon: TrendingUp },
    { mode: "comparison" as const, label: t.dashboard.history, icon: MapPinned },
  ];

  return (
    <div className={sectionCard("p-2")}>
      <div className="grid grid-cols-3 gap-2">
        {items.map(({ mode, label, icon: Icon }) => {
          const active = selectedMode === mode;
          return (
            <button
              key={mode}
              onClick={() => onSelectMode(mode)}
              className={`flex items-center justify-center gap-2 rounded-2xl px-3 py-3 text-sm font-medium transition-all duration-300 ${
                active
                  ? "bg-emerald-400/20 text-white shadow-[inset_0_0_0_1px_rgba(52,211,153,0.4)]"
                  : "bg-slate-900/40 text-slate-300 hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DashboardDateControls({
  t,
  startDate,
  endDate,
  dateRangeDays,
  isValidDateRange,
  showMobileControls,
  onToggleMobileControls,
  onStartDateChange,
  onEndDateChange,
  onPresetSelect,
}: {
  t: Translation;
  startDate: string;
  endDate: string;
  dateRangeDays: number;
  isValidDateRange: boolean;
  showMobileControls: boolean;
  onToggleMobileControls: () => void;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onPresetSelect: (days: number) => void;
}) {
  return (
    <>
      <div className="md:hidden">
        <button
          onClick={onToggleMobileControls}
          className={`${sectionCard(
            "w-full flex items-center justify-between py-4"
          )}`}
        >
          <span className="text-sm font-medium text-white">
            {t.navigation.analysisControls}
          </span>
          <ChevronDown
            className={`h-5 w-5 text-slate-300 transition-transform ${
              showMobileControls ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      <div
        className={`${sectionCard()} ${
          showMobileControls ? "block" : "hidden md:block"
        }`}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-emerald-200/70">
              {t.dashboard.analysisPeriod}
            </p>
            <p className="mt-2 text-sm text-slate-300">
              {dateRangeDays} {t.dashboard.daysSelected}
            </p>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              { label: t.dashboard.quickPresets.sevenDays, days: 7 },
              { label: t.dashboard.quickPresets.thirtyDays, days: 30 },
              { label: t.dashboard.quickPresets.ninetyDays, days: 90 },
              { label: t.dashboard.quickPresets.oneYear, days: 365 },
            ].map(({ label, days }) => (
              <button
                key={days}
                onClick={() => onPresetSelect(days)}
                className="rounded-full border border-white/10 bg-slate-900/50 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <label className="rounded-2xl border border-white/10 bg-slate-950/45 px-4 py-3 text-sm text-slate-300">
            <span className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-slate-400">
              <Calendar className="h-4 w-4" />
              {t.dashboard.startDate}
            </span>
            <input
              type="date"
              value={startDate}
              onChange={(event) => onStartDateChange(event.target.value)}
              className="w-full bg-transparent text-base text-white outline-none"
            />
          </label>
          <label className="rounded-2xl border border-white/10 bg-slate-950/45 px-4 py-3 text-sm text-slate-300">
            <span className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-slate-400">
              <Calendar className="h-4 w-4" />
              {t.dashboard.endDate}
            </span>
            <input
              type="date"
              value={endDate}
              onChange={(event) => onEndDateChange(event.target.value)}
              className="w-full bg-transparent text-base text-white outline-none"
            />
          </label>
        </div>

        {!isValidDateRange && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-amber-300/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
            <AlertTriangle className="h-4 w-4" />
            {t.dashboard.errors.invalidDateRange}
          </div>
        )}
      </div>
    </>
  );
}

export function DashboardActions({
  t,
  language,
  showMobileControls,
  onAnalyzeNDVI,
  onLoadWeather,
  onExportReport,
  stateFieldExists,
  isValidDateRange,
  isLoadingNDVI,
  isLoadingWeather,
}: {
  t: Translation;
  language: "ru" | "kk" | "en";
  showMobileControls: boolean;
  onAnalyzeNDVI: () => void;
  onLoadWeather: () => void;
  onExportReport: () => void;
  stateFieldExists: boolean;
  isValidDateRange: boolean;
  isLoadingNDVI: boolean;
  isLoadingWeather: boolean;
}) {
  const copy = copyByLanguage[language];

  return (
    <div
      className={`grid gap-3 md:grid-cols-3 ${
        showMobileControls ? "grid" : "hidden md:grid"
      }`}
    >
      <button
        onClick={onAnalyzeNDVI}
        disabled={!stateFieldExists || !isValidDateRange || isLoadingNDVI}
        className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-5 py-4 font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoadingNDVI ? (
          <RefreshCw className="h-4 w-4 animate-spin" />
        ) : (
          <Leaf className="h-4 w-4" />
        )}
        {t.dashboard.buttons.analyzeNDVI}
      </button>
      <button
        onClick={onLoadWeather}
        disabled={!stateFieldExists || isLoadingWeather}
        className="flex items-center justify-center gap-2 rounded-2xl border border-sky-300/20 bg-sky-400/10 px-5 py-4 font-semibold text-sky-50 transition hover:bg-sky-400/20 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoadingWeather ? (
          <RefreshCw className="h-4 w-4 animate-spin" />
        ) : (
          <Cloud className="h-4 w-4" />
        )}
        {t.dashboard.buttons.getWeatherData}
      </button>
      <button
        onClick={onExportReport}
        disabled={!stateFieldExists}
        className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/8 px-5 py-4 font-semibold text-white transition hover:bg-white/12 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Download className="h-4 w-4" />
        {copy.exportReport}
      </button>
    </div>
  );
}

export function DashboardHero({
  t,
  language,
  currentNDVIAnalysis,
  comparison,
  dominantZone,
  field,
}: {
  t: Translation;
  language: "ru" | "kk" | "en";
  currentNDVIAnalysis: NDVIAnalysis | null;
  comparison: ComparisonInsight | null;
  dominantZone: ZoneStat | null;
  field: FieldPolygon | null;
}) {
  const copy = copyByLanguage[language];

  return (
    <motion.section
      variants={motionVariant}
      initial="hidden"
      animate="visible"
      className="dd-dashboard-hero overflow-hidden rounded-[32px] p-6"
    >
      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.9fr]">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-emerald-200/70">
            {copy.dashboardPulse}
          </p>
          <h2 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-white md:text-5xl">
            {field?.name || t.dashboard.title}
          </h2>
          <p className="mt-4 max-w-2xl text-sm text-slate-300 md:text-base">
            {copy.liveAnalysis}
          </p>
          <p className="mt-2 text-sm text-emerald-100/85">
            {copy.allSystemsNominal}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[24px] border border-white/10 bg-white/8 p-4">
            <div className="text-xs uppercase tracking-[0.18em] text-slate-400">
              Mean NDVI
            </div>
            <div className="mt-3 text-3xl font-semibold text-white">
              {formatNumber(currentNDVIAnalysis?.averageNDVI, 3)}
            </div>
            <div className="mt-2 text-sm text-slate-300">
              {currentNDVIAnalysis?.healthIcon}{" "}
              {currentNDVIAnalysis
                ? t.dashboard.health[currentNDVIAnalysis.vegetationHealth]
                : "—"}
            </div>
          </div>
          <div className="rounded-[24px] border border-white/10 bg-white/8 p-4">
            <div className="text-xs uppercase tracking-[0.18em] text-slate-400">
              {copy.delta}
            </div>
            <div className="mt-3 flex items-center gap-2 text-3xl font-semibold text-white">
              {comparison?.classification === "improving" ? (
                <ArrowUpRight className="h-6 w-6 text-emerald-300" />
              ) : comparison?.classification === "declining" ? (
                <ArrowDownRight className="h-6 w-6 text-red-300" />
              ) : (
                <Activity className="h-6 w-6 text-sky-300" />
              )}
              {formatNumber(comparison?.deltaMean, 3)}
            </div>
            <div className="mt-2 text-sm text-slate-300">
              {comparison?.changePercent === null || comparison?.changePercent === undefined
                ? "—"
                : `${comparison.changePercent.toFixed(1)}%`}
            </div>
          </div>
          <div className="col-span-2 rounded-[24px] border border-white/10 bg-slate-950/40 p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-slate-400">
                  {copy.zoneMap}
                </div>
                <div className="mt-2 text-lg font-semibold text-white">
                  {dominantZone ? dominantZone.label : "—"}
                </div>
              </div>
              <div className="min-w-[140px] rounded-full bg-white/10 px-4 py-2 text-center text-sm text-slate-100">
                {dominantZone ? `${dominantZone.percentage.toFixed(1)}%` : "—"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

export function EmptyDashboardState({
  language,
}: {
  language: "ru" | "kk" | "en";
}) {
  const copy = copyByLanguage[language];

  return (
    <div className={sectionCard("text-center py-12")}>
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-400/12 text-emerald-200">
        <Radar className="h-7 w-7" />
      </div>
      <h3 className="mt-5 text-xl font-semibold text-white">{copy.dashboardPulse}</h3>
      <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300">{copy.noData}</p>
    </div>
  );
}

export function CurrentOverviewSection({
  language,
  t,
  currentNDVIAnalysis,
  multiIndices,
  zones,
  alerts,
  field,
  locale,
}: {
  language: "ru" | "kk" | "en";
  t: Translation;
  currentNDVIAnalysis: NDVIAnalysis | null;
  multiIndices: MultiIndexResponse["indices"] | null;
  zones: ZoneStat[];
  alerts: AlertItem[];
  field: FieldPolygon | null;
  locale: string;
}) {
  const copy = copyByLanguage[language];
  const totalArea = zones.reduce((sum, zone) => sum + zone.area_ha, 0);
  const uniformity =
    currentNDVIAnalysis && currentNDVIAnalysis.stdNDVI <= 0.1
      ? "High"
      : currentNDVIAnalysis && currentNDVIAnalysis.stdNDVI <= 0.2
      ? "Medium"
      : "Low";

  return (
    <motion.div
      variants={motionVariant}
      initial="hidden"
      animate="visible"
      className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]"
    >
      <div className="space-y-5">
        <section className={sectionCard()}>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-[22px] border border-white/10 bg-white/6 p-4">
              <div className="text-xs uppercase tracking-[0.18em] text-slate-400">
                {copy.areaCoverage}
              </div>
              <div className="mt-3 text-3xl font-semibold text-white">
                {totalArea ? totalArea.toFixed(1) : "—"}
              </div>
              <div className="mt-2 text-sm text-slate-300">ha</div>
            </div>
            <div className="rounded-[22px] border border-white/10 bg-white/6 p-4">
              <div className="text-xs uppercase tracking-[0.18em] text-slate-400">
                {copy.zoneMix}
              </div>
              <div className="mt-3 text-3xl font-semibold text-white">
                {zones.length}
              </div>
              <div className="mt-2 text-sm text-slate-300">{copy.zoneMap}</div>
            </div>
            <div className="rounded-[22px] border border-white/10 bg-white/6 p-4">
              <div className="text-xs uppercase tracking-[0.18em] text-slate-400">
                {copy.fieldUniformity}
              </div>
              <div className="mt-3 text-3xl font-semibold text-white">{uniformity}</div>
              <div className="mt-2 text-sm text-slate-300">
                {formatNumber(currentNDVIAnalysis?.stdNDVI, 3)} std
              </div>
            </div>
          </div>

          {currentNDVIAnalysis && (
            <div className="mt-5 rounded-[24px] border border-emerald-300/15 bg-emerald-400/10 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.2em] text-emerald-100/70">
                    {t.dashboard.currentAnalysis.managementRecommendations}
                  </div>
                  <div className="mt-3 text-lg font-semibold text-white">
                    {currentNDVIAnalysis.healthIcon}{" "}
                    {t.dashboard.health[currentNDVIAnalysis.vegetationHealth]}
                  </div>
                </div>
                <div className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm text-white">
                  {currentNDVIAnalysis.trendIcon}{" "}
                  {t.dashboard.trend[currentNDVIAnalysis.trend]}
                </div>
              </div>
              <div className="mt-4 grid gap-2 text-sm text-emerald-50/90">
                {currentNDVIAnalysis.recommendations.map((rec) => (
                  <div key={rec} className="flex items-start gap-2">
                    <span className="mt-1 h-2 w-2 rounded-full bg-emerald-300" />
                    <span>{rec}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className={sectionCard()}>
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-emerald-300" />
            <h3 className="text-lg font-semibold text-white">{copy.multiIndex}</h3>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {multiIndices &&
              Object.values(multiIndices).map((indexData) => (
                <div
                  key={indexData.index_name}
                  className="rounded-[22px] border border-white/10 bg-slate-950/45 p-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold text-white">
                      {indexData.index_name}
                    </div>
                    <div className="text-xs uppercase tracking-[0.16em] text-slate-400">
                      mean
                    </div>
                  </div>
                  <div className="mt-3 text-2xl font-semibold text-white">
                    {formatNumber(indexData.mean, 3)}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                    <span>min {formatNumber(indexData.min, 3)}</span>
                    <span>max {formatNumber(indexData.max, 3)}</span>
                    <span>std {formatNumber(indexData.std, 3)}</span>
                  </div>
                </div>
              ))}
          </div>
        </section>
      </div>

      <div className="space-y-5">
        <section className={sectionCard()}>
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-300" />
            <h3 className="text-lg font-semibold text-white">{copy.alerts}</h3>
          </div>
          <div className="mt-4 space-y-3">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`rounded-[22px] border px-4 py-4 ${severityClasses(
                  alert.severity
                )}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold">{alert.title}</div>
                    <div className="mt-1 text-sm opacity-90">{alert.description}</div>
                  </div>
                  {alert.value && (
                    <div className="rounded-full bg-black/15 px-3 py-1 text-xs font-semibold">
                      {alert.value}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={sectionCard()}>
          <div className="flex items-center gap-2">
            <MapPinned className="h-5 w-5 text-sky-300" />
            <h3 className="text-lg font-semibold text-white">{copy.zoneMap}</h3>
          </div>
          <div className="mt-4 space-y-3">
            {zones.map((zone) => (
              <div key={zone.zone}>
                <div className="mb-2 flex items-center justify-between text-sm text-slate-200">
                  <span>{zone.label}</span>
                  <span>{zone.percentage.toFixed(1)}%</span>
                </div>
                <div className="h-2 rounded-full bg-white/8">
                  <div
                    className="h-2 rounded-full"
                    style={{
                      width: `${zone.percentage}%`,
                      backgroundColor: zone.color,
                    }}
                  />
                </div>
                <div className="mt-1 text-xs text-slate-400">
                  {zone.area_ha.toFixed(2)} ha
                </div>
              </div>
            ))}
          </div>
        </section>

        {field && (
          <section className={sectionCard()}>
            <div className="flex items-center gap-2">
              <MapPinned className="h-5 w-5 text-emerald-300" />
              <h3 className="text-lg font-semibold text-white">{copy.fieldContext}</h3>
            </div>
            <div className="mt-4 grid gap-3 text-sm text-slate-300 md:grid-cols-2">
              <div>
                <div className="text-xs uppercase tracking-[0.16em] text-slate-500">
                  {t.dashboard.fieldInfo.fieldName}
                </div>
                <div className="mt-2 text-white">{field.name}</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-[0.16em] text-slate-500">
                  {t.dashboard.fieldInfo.centerCoordinates}
                </div>
                <div className="mt-2 text-white">
                  {field.center[0].toFixed(4)}°, {field.center[1].toFixed(4)}°
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-[0.16em] text-slate-500">
                  {t.dashboard.fieldInfo.created}
                </div>
                <div className="mt-2 text-white">
                  {new Date(field.createdAt).toLocaleDateString(locale)}
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-[0.16em] text-slate-500">
                  {t.dashboard.fieldInfo.polygonPoints}
                </div>
                <div className="mt-2 text-white">
                  {field.geometry[0].length - 1} {t.dashboard.fieldInfo.vertices}
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </motion.div>
  );
}

export function TrendIntelligenceSection({
  language,
  ndviHistory,
  comparison,
  multiIndices,
  locale,
}: {
  language: "ru" | "kk" | "en";
  ndviHistory: NDVIHistoryPoint[];
  comparison: ComparisonInsight | null;
  multiIndices: MultiIndexResponse["indices"] | null;
  locale: string;
}) {
  const copy = copyByLanguage[language];
  const chartData = ndviHistory.map((point) => ({
    date: formatShortDate(point.date, locale),
    mean: point.analysis?.averageNDVI ?? 0,
    min: point.stats?.min ?? point.analysis?.minNDVI ?? 0,
    max: point.stats?.max ?? point.analysis?.maxNDVI ?? 0,
  }));

  return (
    <motion.div
      variants={motionVariant}
      initial="hidden"
      animate="visible"
      className="space-y-5"
    >
      <section className={sectionCard()}>
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-emerald-300" />
          <div>
            <h3 className="text-lg font-semibold text-white">{copy.chartHeadline}</h3>
            <p className="mt-1 text-sm text-slate-300">{copy.chartSubline}</p>
          </div>
        </div>
        <div className="mt-6 h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="ndviFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#34d399" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#34d399" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
              <XAxis dataKey="date" stroke="#94a3b8" tickLine={false} axisLine={false} />
              <YAxis stroke="#94a3b8" tickLine={false} axisLine={false} domain={[0, 1]} />
              <Tooltip
                contentStyle={{
                  background: "rgba(15, 23, 42, 0.96)",
                  border: "1px solid rgba(148, 163, 184, 0.2)",
                  borderRadius: 16,
                  color: "#fff",
                }}
              />
              <Area
                type="monotone"
                dataKey="max"
                stroke="transparent"
                fill="url(#ndviFill)"
              />
              <Area
                type="monotone"
                dataKey="mean"
                stroke="#34d399"
                strokeWidth={3}
                fill="url(#ndviFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <section className={sectionCard()}>
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-sky-300" />
            <h3 className="text-lg font-semibold text-white">{copy.delta}</h3>
          </div>
          <div className="mt-4 grid gap-3">
            <div className="rounded-[22px] border border-white/10 bg-slate-950/45 p-4">
              <div className="text-xs uppercase tracking-[0.18em] text-slate-400">
                {copy.baseline}
              </div>
              <div className="mt-2 text-3xl font-semibold text-white">
                {formatNumber(comparison?.baselineMean, 3)}
              </div>
            </div>
            <div className="rounded-[22px] border border-white/10 bg-slate-950/45 p-4">
              <div className="text-xs uppercase tracking-[0.18em] text-slate-400">
                {copy.comparison}
              </div>
              <div className="mt-2 text-3xl font-semibold text-white">
                {formatNumber(comparison?.comparisonMean, 3)}
              </div>
            </div>
            <div className="rounded-[22px] border border-emerald-300/15 bg-emerald-400/10 p-4">
              <div className="text-xs uppercase tracking-[0.18em] text-emerald-100/70">
                {copy.delta}
              </div>
              <div className="mt-2 text-3xl font-semibold text-white">
                {formatNumber(comparison?.deltaMean, 3)}
              </div>
              <div className="mt-2 text-sm text-emerald-50/80">
                {comparison?.changePercent === null || comparison?.changePercent === undefined
                  ? "—"
                  : `${comparison.changePercent.toFixed(1)}%`}
              </div>
              {comparison?.tileUrl && (
                <div className="mt-3 text-xs uppercase tracking-[0.16em] text-emerald-100/70">
                  {copy.tileLayerReady}
                </div>
              )}
            </div>
          </div>
        </section>

        <section className={sectionCard()}>
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-emerald-300" />
            <h3 className="text-lg font-semibold text-white">{copy.multiIndex}</h3>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {multiIndices &&
              Object.values(multiIndices).map((indexData) => (
                <div
                  key={indexData.index_name}
                  className="rounded-[22px] border border-white/10 bg-white/6 p-4"
                >
                  <div className="text-xs uppercase tracking-[0.16em] text-slate-400">
                    {indexData.index_name}
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-white">
                    {formatNumber(indexData.mean, 3)}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                    <span>{formatNumber(indexData.min, 3)}</span>
                    <span>{formatNumber(indexData.max, 3)}</span>
                    <span>{formatNumber(indexData.std, 3)}</span>
                  </div>
                </div>
              ))}
          </div>
        </section>
      </div>
    </motion.div>
  );
}

export function OperationsSection({
  language,
  weatherData,
  weatherStats,
  cropCalendar,
  fieldBenchmarks,
  onExportReport,
}: {
  language: "ru" | "kk" | "en";
  weatherData: WeatherDay[] | null;
  weatherStats: WeatherStats | null;
  cropCalendar: CropCalendarItem[];
  fieldBenchmarks: FieldBenchmark[];
  onExportReport: () => void;
}) {
  const copy = copyByLanguage[language];

  return (
    <motion.div
      variants={motionVariant}
      initial="hidden"
      animate="visible"
      className="space-y-5"
    >
      <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <section className={sectionCard()}>
          <div className="flex items-center gap-2">
            <Cloud className="h-5 w-5 text-sky-300" />
            <h3 className="text-lg font-semibold text-white">{copy.conditions}</h3>
          </div>
          {weatherStats ? (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div className="rounded-[22px] border border-white/10 bg-white/6 p-4">
                <div className="text-xs uppercase tracking-[0.16em] text-slate-400">
                  Temp
                </div>
                <div className="mt-2 text-2xl font-semibold text-white">
                  {weatherStats.avgTempMax}° / {weatherStats.avgTempMin}°
                </div>
              </div>
              <div className="rounded-[22px] border border-white/10 bg-white/6 p-4">
                <div className="text-xs uppercase tracking-[0.16em] text-slate-400">
                  Rain
                </div>
                <div className="mt-2 text-2xl font-semibold text-white">
                  {weatherStats.totalPrecipitation} mm
                </div>
              </div>
              <div className="rounded-[22px] border border-white/10 bg-white/6 p-4">
                <div className="text-xs uppercase tracking-[0.16em] text-slate-400">
                  Wind
                </div>
                <div className="mt-2 text-2xl font-semibold text-white">
                  {weatherStats.avgWindSpeed} km/h
                </div>
              </div>
              <div className="rounded-[22px] border border-white/10 bg-white/6 p-4">
                <div className="text-xs uppercase tracking-[0.16em] text-slate-400">
                  Weather
                </div>
                <div className="mt-2 text-lg font-semibold text-white">
                  {weatherStats.dominantWeather
                    ? `${weatherStats.dominantWeather.icon} ${weatherStats.dominantWeather.description}`
                    : "—"}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-[22px] border border-dashed border-white/10 bg-slate-950/40 p-4 text-sm text-slate-300">
              Weather analytics will appear after the weather sync finishes.
            </div>
          )}

          {weatherData && weatherData.length > 0 && (
            <div className="mt-4 grid gap-2">
              {weatherData.slice(0, 4).map((day) => (
                <div
                  key={day.date}
                  className="flex items-center justify-between rounded-2xl border border-white/8 bg-slate-950/35 px-4 py-3 text-sm text-slate-200"
                >
                  <span>{formatShortDate(day.date, "en-US")}</span>
                  <span>
                    {day.weathercode && WeatherCodes[day.weathercode]
                      ? WeatherCodes[day.weathercode].icon
                      : "•"}{" "}
                    {day.tempMax}° / {day.tempMin}°
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={sectionCard()}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-emerald-300" />
              <h3 className="text-lg font-semibold text-white">{copy.cropCalendar}</h3>
            </div>
            <button
              onClick={onExportReport}
              className="rounded-full border border-white/10 bg-white/8 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-white/12"
            >
              {copy.exportReport}
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {cropCalendar.map((item) => (
              <div
                key={item.id}
                className={`rounded-[22px] border px-4 py-4 ${stageClasses(
                  item.status
                )}`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold">{item.title}</div>
                    <div className="mt-1 text-sm opacity-90">{item.note}</div>
                  </div>
                  <div className="rounded-full bg-black/15 px-3 py-1 text-xs uppercase tracking-[0.16em]">
                    {item.status === "current"
                      ? copy.activeStage
                      : item.status === "completed"
                      ? copy.finished
                      : copy.upcoming}
                  </div>
                </div>
                <div className="mt-3 text-xs uppercase tracking-[0.16em] opacity-70">
                  {item.months}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className={sectionCard()}>
        <div className="flex items-center gap-2">
          <Radar className="h-5 w-5 text-amber-300" />
          <h3 className="text-lg font-semibold text-white">{copy.benchmarks}</h3>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {fieldBenchmarks.map((field) => (
            <div
              key={field.id}
              className={`rounded-[22px] border p-4 ${
                field.isCurrent
                  ? "border-emerald-300/25 bg-emerald-400/10"
                  : "border-white/10 bg-white/6"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs uppercase tracking-[0.16em] text-slate-400">
                    {field.isCurrent ? copy.currentLeader : copy.otherFields}
                  </div>
                  <div className="mt-2 text-lg font-semibold text-white">
                    {field.name}
                  </div>
                </div>
                <div className="rounded-full bg-black/15 px-3 py-1 text-xs font-semibold text-slate-100">
                  #{field.rank}
                </div>
              </div>
              <div className="mt-5 text-3xl font-semibold text-white">
                {field.mean.toFixed(3)}
              </div>
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
