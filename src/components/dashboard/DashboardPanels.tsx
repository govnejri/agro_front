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
import {
  FieldPolygon,
  MultiIndexResponse,
  ZoneStat,
  WeatherResponse,
} from "../../types/api";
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
  maxPrecipitationDay: number;
  hottestDay: number;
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
  cropMetadata?: FieldPolygon["cropMetadata"];
  crop_type?: FieldPolygon["crop_type"];
  season_year?: FieldPolygon["season_year"];
  area_ha?: FieldPolygon["area_ha"];
  planting_date?: FieldPolygon["planting_date"];
  expected_harvest_date?: FieldPolygon["expected_harvest_date"];
}

export interface ComparisonInsight {
  baselineMean: number;
  comparisonMean: number;
  deltaMean: number;
  changePercent: number | null;
  classification: "improving" | "declining" | "stable";
  tileUrl?: string;
}

export interface AnalysisDateWindow {
  start: string;
  end: string;
}

export interface AnalysisWindowMeta {
  requestedWindow: AnalysisDateWindow;
  observedWindow: AnalysisDateWindow | null;
  comparisonWindow: {
    baselineRequested: AnalysisDateWindow;
    baselineObserved: AnalysisDateWindow | null;
    currentRequested: AnalysisDateWindow;
    currentObserved: AnalysisDateWindow | null;
  };
  samplesRequested: number;
  samplesReturned: number;
  sampledDates: string[];
  seriesMode: "sampled" | "daily";
  backendMayExpandWindows: boolean;
}

export interface BenchmarkSummary {
  mode: "comparable" | "raw";
  excludedCount: number;
  hasMixedContext: boolean;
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
    chartSubline: "Линия показывает средние значения по возвращённым точкам, а заливка даёт контекст разброса.",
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
    chartSubline: "Сызық қайтарылған нүктелердің орташа мәнін көрсетеді, ал бояу ауытқу контекстін береді.",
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
    chartSubline: "The line shows returned mean values while the fill gives a rough spread context.",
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

const analyticsCopyByLanguage = {
  ru: {
    howToRead: "Как читать эти данные",
    whatWentIntoAnalysis: "Что реально попало в анализ",
    selectedWindow: "Вы выбрали период",
    observedWindow: "Подходящие спутниковые снимки найдены в",
    reliability: "Надёжность данных",
    reliabilityHigh: "Высокая",
    reliabilityMedium: "Средняя",
    reliabilityLow: "Низкая",
    sampledSeries: "График построен по отдельным датам спутниковых снимков, а не по каждому календарному дню.",
    dailySeries: "График построен как ежедневный ряд.",
    requestedPoints: "Планировали точек",
    returnedPoints: "Реально использовано",
    sampledDates: "Даты спутниковых наблюдений",
    comparisonRule: "Как считается сравнение",
    comparisonHint:
      "Текущий период сравнивается с предыдущим окном той же длины. Если снимков мало, сервис расширяет поиск вокруг периода.",
    expandedHint:
      "Поиск снимков был расширен, поэтому реальные даты наблюдений шире, чем выбранный период.",
    latestPoint: "Последняя точка",
    strongestPoint: "Лучший сигнал",
    weakestPoint: "Самый слабый сигнал",
    observations: "Спутниковых дат",
    tooltipDate: "Дата снимка",
    tooltipMean: "Средний NDVI",
    tooltipMin: "Минимум",
    tooltipMax: "Максимум",
    chartClarifier:
      "Каждая точка на графике это отдельная дата спутникового снимка. Если спутник не видел поле из-за облаков, точки за этот день не будет.",
    whatChartShows: "Что показывает график",
  },
  kk: {
    howToRead: "Бұл деректерді қалай оқу керек",
    whatWentIntoAnalysis: "Талдауға нақты не кірді",
    selectedWindow: "Сіз таңдаған кезең",
    observedWindow: "Қолайлы спутниктік суреттер табылған аралық",
    reliability: "Дерек сенімділігі",
    reliabilityHigh: "Жоғары",
    reliabilityMedium: "Орташа",
    reliabilityLow: "Төмен",
    sampledSeries: "График әр күн бойынша емес, спутниктік бақылау күндері бойынша салынған.",
    dailySeries: "График күн сайынғы қатар ретінде құрылған.",
    requestedPoints: "Жоспарланған нүктелер",
    returnedPoints: "Нақты қолданылған",
    sampledDates: "Спутниктік бақылау күндері",
    comparisonRule: "Салыстыру қалай есептеледі",
    comparisonHint:
      "Ағымдағы кезең дәл сондай ұзындықтағы алдыңғы кезеңмен салыстырылады. Сурет аз болса, сервис іздеуді кеңейтеді.",
    expandedHint:
      "Суреттерді іздеу кеңейтілді, сондықтан нақты бақылау күндері таңдалған кезеңнен кең болуы мүмкін.",
    latestPoint: "Соңғы нүкте",
    strongestPoint: "Ең күшті сигнал",
    weakestPoint: "Ең әлсіз сигнал",
    observations: "Спутниктік күндер",
    tooltipDate: "Сурет күні",
    tooltipMean: "Орташа NDVI",
    tooltipMin: "Минимум",
    tooltipMax: "Максимум",
    chartClarifier:
      "Графиктегі әр нүкте бұл спутниктік сурет күні. Егер бұлт болса, сол күнге нүкте болмауы мүмкін.",
    whatChartShows: "График нені көрсетеді",
  },
  en: {
    howToRead: "How to read this data",
    whatWentIntoAnalysis: "What actually went into the analysis",
    selectedWindow: "You selected",
    observedWindow: "Usable satellite imagery was found in",
    reliability: "Data reliability",
    reliabilityHigh: "High",
    reliabilityMedium: "Medium",
    reliabilityLow: "Low",
    sampledSeries: "This chart uses separate satellite observation dates, not every calendar day.",
    dailySeries: "This chart is a daily series.",
    requestedPoints: "Planned points",
    returnedPoints: "Actually used",
    sampledDates: "Satellite observation dates",
    comparisonRule: "How comparison works",
    comparisonHint:
      "The current period is compared against the previous window of the same length. If imagery is sparse, the service expands the search around that period.",
    expandedHint:
      "The image search was expanded, so actual observation dates are wider than the period you selected.",
    latestPoint: "Latest point",
    strongestPoint: "Strongest signal",
    weakestPoint: "Weakest signal",
    observations: "Satellite dates",
    tooltipDate: "Image date",
    tooltipMean: "Mean NDVI",
    tooltipMin: "Minimum",
    tooltipMax: "Maximum",
    chartClarifier:
      "Each point is a separate satellite image date. If clouds blocked the field, that day will not appear as a point.",
    whatChartShows: "What the chart shows",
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

function formatWindow(window: AnalysisDateWindow | null, locale: string) {
  if (!window) {
    return "—";
  }

  return `${parseDate(window.start).toLocaleDateString(locale)} - ${parseDate(window.end).toLocaleDateString(
    locale
  )}`;
}

function formatFieldCrop(
  field: Pick<FieldPolygon, "cropMetadata" | "crop_type"> | null,
  t: Translation
) {
  const metadata = field?.cropMetadata;
  if (metadata?.customCropName?.trim()) {
    return metadata.customCropName.trim();
  }

  const cropType = metadata?.cropType || field?.crop_type;
  if (!cropType) {
    return t.dashboard.fieldInfo.notSpecified;
  }

  const cropOptions = t.fieldSetup.metadata.cropOptions;
  return cropType in cropOptions
    ? cropOptions[cropType as keyof typeof cropOptions]
    : cropType;
}

function formatFieldSeason(
  field: Pick<FieldPolygon, "cropMetadata" | "season_year" | "planting_date" | "expected_harvest_date"> | null,
  t: Translation
) {
  const metadata = field?.cropMetadata;
  if (metadata?.seasonLabel?.trim()) {
    return metadata.seasonLabel.trim();
  }

  if (field?.planting_date && field.expected_harvest_date) {
    return `${field.planting_date} -> ${field.expected_harvest_date}`;
  }

  if (metadata?.seasonYear) {
    return String(metadata.seasonYear);
  }

  if (field?.season_year) {
    return String(field.season_year);
  }

  return t.dashboard.fieldInfo.notSpecified;
}

function formatNumber(value: number | null | undefined, digits = 2) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }

  return value.toFixed(digits);
}

function getWindowSpanDays(window: AnalysisDateWindow | null) {
  if (!window) {
    return 0;
  }

  const ms = parseDate(window.end).getTime() - parseDate(window.start).getTime();
  return Math.max(1, Math.round(ms / 86400000) + 1);
}

function getReliabilityMeta(
  analysisWindow: AnalysisWindowMeta,
  language: "ru" | "kk" | "en"
) {
  const copy = analyticsCopyByLanguage[language];
  const requestedSpan = getWindowSpanDays(analysisWindow.requestedWindow);
  const observedSpan = getWindowSpanDays(
    analysisWindow.observedWindow ?? analysisWindow.requestedWindow
  );
  const expansionDays = Math.max(0, observedSpan - requestedSpan);
  const fillRate =
    analysisWindow.samplesRequested > 0
      ? analysisWindow.samplesReturned / analysisWindow.samplesRequested
      : 0;

  if (analysisWindow.samplesReturned <= 2 || fillRate < 0.55 || expansionDays > 45) {
    return {
      label: copy.reliabilityLow,
      toneClass:
        "border-rose-300/40 bg-rose-500/10 text-[var(--text-primary)]",
      reason:
        language === "ru"
          ? "Мало спутниковых дат или сервису пришлось сильно расширить окно поиска."
          : language === "kk"
          ? "Спутниктік күндер аз немесе сервис іздеу терезесін қатты кеңейтті."
          : "Few satellite dates were available or the service had to widen the search window heavily.",
    };
  }

  if (fillRate < 0.85 || expansionDays > 14) {
    return {
      label: copy.reliabilityMedium,
      toneClass:
        "border-amber-300/40 bg-amber-500/10 text-[var(--text-primary)]",
      reason:
        language === "ru"
          ? "Снимков достаточно для чтения тренда, но покрытие не идеально."
          : language === "kk"
          ? "Трендті оқу үшін сурет жеткілікті, бірақ қамту мінсіз емес."
          : "There is enough imagery to read the trend, but coverage is not ideal.",
    };
  }

  return {
    label: copy.reliabilityHigh,
    toneClass:
      "border-emerald-300/40 bg-emerald-500/10 text-[var(--text-primary)]",
    reason:
      language === "ru"
        ? "Найдено достаточно спутниковых дат без сильного расширения окна."
        : language === "kk"
        ? "Іздеу терезесін қатты кеңейтпей жеткілікті спутниктік күн табылды."
        : "Enough satellite dates were found without heavily expanding the search window.",
  };
}

function severityClasses(severity: AlertItem["severity"]) {
  if (severity === "high") {
    return "border-red-400/35 bg-red-500/10 text-[var(--text-primary)]";
  }
  if (severity === "medium") {
    return "border-amber-400/35 bg-amber-400/10 text-[var(--text-primary)]";
  }
  return "border-emerald-400/35 bg-emerald-400/10 text-[var(--text-primary)]";
}

function stageClasses(status: CropCalendarItem["status"]) {
  if (status === "current") {
    return "border-emerald-300/40 bg-emerald-400/12 text-[var(--text-primary)]";
  }
  if (status === "completed") {
    return "border-[var(--border-color)] bg-[var(--surface-soft)] text-[var(--text-primary)]";
  }
  return "border-sky-400/30 bg-sky-500/10 text-[var(--text-primary)]";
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
                  ? "bg-[var(--surface-brand)] text-[var(--text-primary)] shadow-[inset_0_0_0_1px_rgba(52,211,153,0.4)]"
                  : "bg-[var(--surface-soft)] text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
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
  maxDate,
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
  maxDate: string;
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
          <span className="text-sm font-medium text-[var(--text-primary)]">
            {t.navigation.analysisControls}
          </span>
          <ChevronDown
            className={`h-5 w-5 text-[var(--text-secondary)] transition-transform ${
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
            <p className="text-sm uppercase tracking-[0.24em] text-[var(--accent-strong)]">
              {t.dashboard.analysisPeriod}
            </p>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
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
                className="rounded-full border border-[var(--border-color)] bg-[var(--surface-soft)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <label className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-soft)] px-4 py-3 text-sm text-[var(--text-secondary)]">
            <span className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">
              <Calendar className="h-4 w-4" />
              {t.dashboard.startDate}
            </span>
            <input
              type="date"
              value={startDate}
              max={maxDate}
              onChange={(event) => onStartDateChange(event.target.value)}
              className="w-full bg-transparent text-base text-[var(--text-primary)] outline-none"
            />
          </label>
          <label className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-soft)] px-4 py-3 text-sm text-[var(--text-secondary)]">
            <span className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">
              <Calendar className="h-4 w-4" />
              {t.dashboard.endDate}
            </span>
            <input
              type="date"
              value={endDate}
              max={maxDate}
              onChange={(event) => onEndDateChange(event.target.value)}
              className="w-full bg-transparent text-base text-[var(--text-primary)] outline-none"
            />
          </label>
        </div>

        {!isValidDateRange && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-soft)] px-4 py-3 text-sm text-[var(--text-primary)]">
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
        className="flex items-center justify-center gap-2 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-soft)] px-5 py-4 font-semibold text-[var(--text-primary)] transition hover:bg-[var(--surface-muted)] disabled:cursor-not-allowed disabled:opacity-60"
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
        className="flex items-center justify-center gap-2 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-soft)] px-5 py-4 font-semibold text-[var(--text-primary)] transition hover:bg-[var(--surface-muted)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Download className="h-4 w-4" />
        {copy.exportReport}
      </button>
    </div>
  );
}

export function AnalysisWindowSection({
  t,
  locale,
  analysisWindow,
}: {
  t: Translation;
  locale: string;
  analysisWindow: AnalysisWindowMeta | null;
}) {
  if (!analysisWindow) {
    return null;
  }

  const language = locale.startsWith("ru") ? "ru" : locale.startsWith("kk") ? "kk" : "en";
  const copy = analyticsCopyByLanguage[language];
  const reliability = getReliabilityMeta(analysisWindow, language);

  return (
    <section className={sectionCard()}>
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--accent-strong)]">
            {copy.howToRead}
          </p>
          <h3 className="mt-2 text-xl font-semibold text-[var(--text-primary)]">
            {copy.whatWentIntoAnalysis}
          </h3>
        </div>
        <div className="rounded-full border border-[var(--border-color)] bg-[var(--surface-soft)] px-4 py-2 text-xs uppercase tracking-[0.16em] text-[var(--text-secondary)]">
          {copy.returnedPoints}: {analysisWindow.samplesReturned}
        </div>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-[24px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
            <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {copy.selectedWindow}
            </div>
            <div className="mt-2 text-base font-semibold text-[var(--text-primary)]">
              {formatWindow(analysisWindow.requestedWindow, locale)}
            </div>
          </div>
          <div className="rounded-[24px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
            <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {copy.observedWindow}
            </div>
            <div className="mt-2 text-base font-semibold text-[var(--text-primary)]">
              {formatWindow(analysisWindow.observedWindow, locale)}
            </div>
            {analysisWindow.backendMayExpandWindows && (
              <div className="mt-2 text-xs text-[var(--text-secondary)]">
                {copy.expandedHint}
              </div>
            )}
          </div>
          <div className={`rounded-[24px] border p-4 ${reliability.toneClass}`}>
            <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {copy.reliability}
            </div>
            <div className="mt-2 text-base font-semibold text-[var(--text-primary)]">
              {reliability.label}
            </div>
            <div className="mt-2 text-sm text-[var(--text-secondary)]">
              {reliability.reason}
            </div>
          </div>
        </div>

        <div className="rounded-[24px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
          <div className="text-xs uppercase tracking-[0.16em] text-[var(--accent-strong)]">
            {copy.whatChartShows}
          </div>
          <div className="mt-3 text-sm leading-7 text-[var(--text-primary)]">
            {analysisWindow.seriesMode === "daily" ? copy.dailySeries : copy.sampledSeries}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[18px] border border-[var(--border-color)] bg-[var(--surface)] px-4 py-3">
              <div className="text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
                {copy.requestedPoints}
              </div>
              <div className="mt-2 text-xl font-semibold text-[var(--text-primary)]">
                {analysisWindow.samplesRequested}
              </div>
            </div>
            <div className="rounded-[18px] border border-[var(--border-color)] bg-[var(--surface)] px-4 py-3">
              <div className="text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
                {copy.returnedPoints}
              </div>
              <div className="mt-2 text-xl font-semibold text-[var(--text-primary)]">
                {analysisWindow.samplesReturned}
              </div>
            </div>
          </div>
        </div>
      </div>

      {analysisWindow.sampledDates.length > 0 && (
        <div className="mt-4 rounded-[24px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
          <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
            {copy.sampledDates}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {analysisWindow.sampledDates.map((date) => (
              <span
                key={date}
                className="rounded-full border border-[var(--border-color)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
              >
                {parseDate(date).toLocaleDateString(locale)}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 rounded-[24px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
        <div className="text-xs uppercase tracking-[0.16em] text-[var(--accent-strong)]">
          {copy.comparisonRule}
        </div>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <div className="rounded-[20px] border border-[var(--border-color)] bg-[var(--surface)] p-4">
            <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {t.dashboard.windowing.requestedBaseline}
            </div>
            <div className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
              {formatWindow(analysisWindow.comparisonWindow.baselineRequested, locale)}
            </div>
            {analysisWindow.comparisonWindow.baselineObserved && (
              <div className="mt-2 text-xs text-[var(--text-secondary)]">
                {copy.observedWindow}:{" "}
                {formatWindow(analysisWindow.comparisonWindow.baselineObserved, locale)}
              </div>
            )}
          </div>
          <div className="rounded-[20px] border border-[var(--border-color)] bg-[var(--surface)] p-4">
            <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {t.dashboard.windowing.requestedCurrent}
            </div>
            <div className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
              {formatWindow(analysisWindow.comparisonWindow.currentRequested, locale)}
            </div>
            {analysisWindow.comparisonWindow.currentObserved && (
              <div className="mt-2 text-xs text-[var(--text-secondary)]">
                {copy.observedWindow}:{" "}
                {formatWindow(analysisWindow.comparisonWindow.currentObserved, locale)}
              </div>
            )}
          </div>
        </div>
        <p className="mt-4 text-sm leading-7 text-[var(--text-secondary)]">
          {copy.comparisonHint}
        </p>
      </div>
    </section>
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
          <p className="text-xs uppercase tracking-[0.28em] text-[var(--accent-strong)]">
            {copy.dashboardPulse}
          </p>
          <h2 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-[var(--text-primary)] md:text-5xl">
            {field?.name || t.dashboard.title}
          </h2>
          <p className="mt-4 max-w-2xl text-sm text-[var(--text-secondary)] md:text-base">
            {copy.liveAnalysis}
          </p>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {copy.allSystemsNominal}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[24px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
            <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
              {t.dashboard.trendAnalysis.averageNDVI}
            </div>
            <div className="mt-3 text-3xl font-semibold text-[var(--text-primary)]">
              {formatNumber(currentNDVIAnalysis?.averageNDVI, 3)}
            </div>
            <div className="mt-2 text-sm text-[var(--text-secondary)]">
              {currentNDVIAnalysis?.healthIcon}{" "}
              {currentNDVIAnalysis
                ? t.dashboard.health[currentNDVIAnalysis.vegetationHealth]
                : "—"}
            </div>
          </div>
          <div className="rounded-[24px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
            <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
              {copy.delta}
            </div>
            <div className="mt-3 flex items-center gap-2 text-3xl font-semibold text-[var(--text-primary)]">
              {comparison?.classification === "improving" ? (
                <ArrowUpRight className="h-6 w-6 text-emerald-300" />
              ) : comparison?.classification === "declining" ? (
                <ArrowDownRight className="h-6 w-6 text-red-300" />
              ) : (
                <Activity className="h-6 w-6 text-sky-300" />
              )}
              {formatNumber(comparison?.deltaMean, 3)}
            </div>
            <div className="mt-2 text-sm text-[var(--text-secondary)]">
              {comparison?.changePercent === null || comparison?.changePercent === undefined
                ? "—"
                : `${comparison.changePercent.toFixed(1)}%`}
            </div>
          </div>
          <div className="col-span-2 rounded-[24px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  {copy.zoneMap}
                </div>
                <div className="mt-2 text-lg font-semibold text-[var(--text-primary)]">
                  {dominantZone ? dominantZone.label : "—"}
                </div>
              </div>
              <div className="min-w-[140px] rounded-full border border-[var(--border-color)] bg-[var(--surface)] px-4 py-2 text-center text-sm text-[var(--text-primary)]">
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
      <h3 className="mt-5 text-xl font-semibold text-[var(--text-primary)]">{copy.dashboardPulse}</h3>
      <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--text-secondary)]">{copy.noData}</p>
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
      ? t.dashboard.variability.high
      : currentNDVIAnalysis && currentNDVIAnalysis.stdNDVI <= 0.2
      ? t.dashboard.variability.medium
      : t.dashboard.variability.low;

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
            <div className="rounded-[22px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
              <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                {copy.areaCoverage}
              </div>
              <div className="mt-3 text-3xl font-semibold text-[var(--text-primary)]">
                {totalArea ? totalArea.toFixed(1) : "—"}
              </div>
              <div className="mt-2 text-sm text-[var(--text-secondary)]">ha</div>
            </div>
            <div className="rounded-[22px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
              <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                {copy.zoneMix}
              </div>
              <div className="mt-3 text-3xl font-semibold text-[var(--text-primary)]">
                {zones.length}
              </div>
              <div className="mt-2 text-sm text-[var(--text-secondary)]">{copy.zoneMap}</div>
            </div>
            <div className="rounded-[22px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
              <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                {copy.fieldUniformity}
              </div>
              <div className="mt-3 text-3xl font-semibold text-[var(--text-primary)]">{uniformity}</div>
              <div className="mt-2 text-sm text-[var(--text-secondary)]">
                {formatNumber(currentNDVIAnalysis?.stdNDVI, 3)} std
              </div>
            </div>
          </div>

          {currentNDVIAnalysis && (
            <div className="mt-5 rounded-[24px] border border-emerald-300/15 bg-emerald-400/10 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.2em] text-[var(--accent-strong)]">
                    {t.dashboard.currentAnalysis.managementRecommendations}
                  </div>
                  <div className="mt-3 text-lg font-semibold text-[var(--text-primary)]">
                    {currentNDVIAnalysis.healthIcon}{" "}
                    {t.dashboard.health[currentNDVIAnalysis.vegetationHealth]}
                  </div>
                </div>
                <div className="rounded-full border border-[var(--border-color)] bg-[var(--surface)] px-4 py-2 text-sm text-[var(--text-primary)]">
                  {currentNDVIAnalysis.trendIcon}{" "}
                  {t.dashboard.trend[currentNDVIAnalysis.trend]}
                </div>
              </div>
              <div className="mt-4 grid gap-2 text-sm text-[var(--text-primary)]">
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
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">{copy.multiIndex}</h3>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {multiIndices &&
              Object.values(multiIndices).map((indexData) => (
                <div
                  key={indexData.index_name}
                  className="rounded-[22px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {indexData.index_name}
                    </div>
                    <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                      mean
                    </div>
                  </div>
                  <div className="mt-3 text-2xl font-semibold text-[var(--text-primary)]">
                    {formatNumber(indexData.mean, 3)}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-[var(--text-secondary)]">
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
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">{copy.alerts}</h3>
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
                    <div className="rounded-full border border-[var(--border-color)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold">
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
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">{copy.zoneMap}</h3>
          </div>
          <div className="mt-4 space-y-3">
            {zones.map((zone) => (
              <div key={zone.zone}>
                <div className="mb-2 flex items-center justify-between text-sm text-[var(--text-primary)]">
                  <span>{zone.label}</span>
                  <span>{zone.percentage.toFixed(1)}%</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--surface-muted)]">
                  <div
                    className="h-2 rounded-full"
                    style={{
                      width: `${zone.percentage}%`,
                      backgroundColor: zone.color,
                    }}
                  />
                </div>
                <div className="mt-1 text-xs text-[var(--text-secondary)]">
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
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">{copy.fieldContext}</h3>
            </div>
            <div className="mt-4 grid gap-3 text-sm text-[var(--text-secondary)] md:grid-cols-2 xl:grid-cols-3">
              <div>
                <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {t.dashboard.fieldInfo.fieldName}
                </div>
                <div className="mt-2 text-[var(--text-primary)]">{field.name}</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {t.dashboard.fieldInfo.centerCoordinates}
                </div>
                <div className="mt-2 text-[var(--text-primary)]">
                  {field.center[0].toFixed(4)}°, {field.center[1].toFixed(4)}°
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {t.dashboard.fieldInfo.crop}
                </div>
                <div className="mt-2 text-[var(--text-primary)]">{formatFieldCrop(field, t)}</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {t.dashboard.fieldInfo.variety}
                </div>
                <div className="mt-2 text-[var(--text-primary)]">
                  {field.cropMetadata?.variety?.trim() || t.dashboard.fieldInfo.notSpecified}
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {t.dashboard.fieldInfo.season}
                </div>
                <div className="mt-2 text-[var(--text-primary)]">{formatFieldSeason(field, t)}</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {t.dashboard.fieldInfo.created}
                </div>
                <div className="mt-2 text-[var(--text-primary)]">
                  {new Date(field.createdAt).toLocaleDateString(locale)}
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {t.dashboard.fieldInfo.area}
                </div>
                <div className="mt-2 text-[var(--text-primary)]">
                  {field.area_ha ? `${field.area_ha.toFixed(1)} ha` : t.dashboard.fieldInfo.notSpecified}
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {t.dashboard.fieldInfo.polygonPoints}
                </div>
                <div className="mt-2 text-[var(--text-primary)]">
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
  t,
  language,
  ndviHistory,
  comparison,
  multiIndices,
  analysisWindow,
  locale,
}: {
  t: Translation;
  language: "ru" | "kk" | "en";
  ndviHistory: NDVIHistoryPoint[];
  comparison: ComparisonInsight | null;
  multiIndices: MultiIndexResponse["indices"] | null;
  analysisWindow: AnalysisWindowMeta | null;
  locale: string;
}) {
  const copy = copyByLanguage[language];
  const analyticsCopy = analyticsCopyByLanguage[language];
  const chartData = ndviHistory.map((point) => ({
    fullDate: parseDate(point.date).toLocaleDateString(locale),
    date: formatShortDate(point.date, locale),
    mean: point.analysis?.averageNDVI ?? 0,
    min: point.stats?.min ?? point.analysis?.minNDVI ?? 0,
    max: point.stats?.max ?? point.analysis?.maxNDVI ?? 0,
  }));
  const latestPoint = chartData[chartData.length - 1] ?? null;
  const strongestPoint =
    chartData.length > 0 ? [...chartData].sort((left, right) => right.mean - left.mean)[0] : null;
  const weakestPoint =
    chartData.length > 0 ? [...chartData].sort((left, right) => left.mean - right.mean)[0] : null;

  return (
    <motion.div
      variants={motionVariant}
      initial="hidden"
      animate="visible"
      className="space-y-5"
    >
      <section className={sectionCard()}>
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-300" />
            <div>
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                {copy.chartHeadline}
              </h3>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {analyticsCopy.chartClarifier}
              </p>
            </div>
          </div>
          <div className="rounded-full border border-[var(--border-color)] bg-[var(--surface-soft)] px-4 py-2 text-xs uppercase tracking-[0.16em] text-[var(--text-secondary)]">
            {analysisWindow?.seriesMode === "daily"
              ? t.dashboard.windowing.dailySeries
              : t.dashboard.windowing.sampledSeries}
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: analyticsCopy.latestPoint,
              value: latestPoint ? formatNumber(latestPoint.mean, 3) : "—",
            },
            {
              label: analyticsCopy.strongestPoint,
              value: strongestPoint ? formatNumber(strongestPoint.mean, 3) : "—",
            },
            {
              label: analyticsCopy.weakestPoint,
              value: weakestPoint ? formatNumber(weakestPoint.mean, 3) : "—",
            },
            {
              label: analyticsCopy.observations,
              value: String(chartData.length),
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-[20px] border border-[var(--border-color)] bg-[var(--surface-soft)] px-4 py-4"
            >
              <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {item.label}
              </div>
              <div className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
                {item.value}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-[20px] border border-[var(--border-color)] bg-[var(--surface-soft)] px-4 py-3 text-sm text-[var(--text-secondary)]">
          {analysisWindow?.seriesMode === "daily"
            ? t.dashboard.windowing.dailySeriesHint
            : analyticsCopy.chartClarifier}
        </div>
        <div className="mt-6 h-[280px] rounded-[24px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4 md:h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="ndviFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#34d399" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#34d399" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(148, 163, 184, 0.18)" vertical={false} />
              <XAxis dataKey="date" stroke="#94a3b8" tickLine={false} axisLine={false} />
              <YAxis stroke="#94a3b8" tickLine={false} axisLine={false} domain={[0, 1]} />
              <Tooltip
                formatter={(value: number | string, name: string) => {
                  const labelMap: Record<string, string> = {
                    mean: analyticsCopy.tooltipMean,
                    min: analyticsCopy.tooltipMin,
                    max: analyticsCopy.tooltipMax,
                  };

                  return [formatNumber(typeof value === "number" ? value : Number(value), 3), labelMap[name] ?? name];
                }}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.fullDate
                    ? `${analyticsCopy.tooltipDate}: ${payload[0].payload.fullDate}`
                    : ""
                }
                contentStyle={{
                  background: "var(--surface)",
                  border: "1px solid var(--border-color)",
                  borderRadius: 16,
                  color: "var(--text-primary)",
                }}
              />
              <Area
                type="monotone"
                dataKey="max"
                stroke="#7dd3fc"
                strokeOpacity={0.15}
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
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">{copy.delta}</h3>
          </div>
          <div className="mt-4 grid gap-3">
            <div className="rounded-[22px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
              <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                {t.dashboard.windowing.requestedBaseline}
              </div>
              <div className="mt-2 text-3xl font-semibold text-[var(--text-primary)]">
                {formatNumber(comparison?.baselineMean, 3)}
              </div>
              <div className="mt-2 text-xs text-[var(--text-secondary)]">
                {analysisWindow
                  ? formatWindow(analysisWindow.comparisonWindow.baselineRequested, locale)
                  : "—"}
              </div>
            </div>
            <div className="rounded-[22px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
              <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                {t.dashboard.windowing.requestedCurrent}
              </div>
              <div className="mt-2 text-3xl font-semibold text-[var(--text-primary)]">
                {formatNumber(comparison?.comparisonMean, 3)}
              </div>
              <div className="mt-2 text-xs text-[var(--text-secondary)]">
                {analysisWindow
                  ? formatWindow(analysisWindow.comparisonWindow.currentRequested, locale)
                  : "—"}
              </div>
            </div>
            <div className="rounded-[22px] border border-emerald-300/20 bg-emerald-400/10 p-4">
              <div className="text-xs uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-100/70">
                {copy.delta}
              </div>
              <div className="mt-2 text-3xl font-semibold text-[var(--text-primary)]">
                {formatNumber(comparison?.deltaMean, 3)}
              </div>
              <div className="mt-2 text-sm text-[var(--text-secondary)]">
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
          {analysisWindow?.backendMayExpandWindows && (
            <div className="mt-4 rounded-[20px] border border-amber-300/20 bg-amber-400/10 px-4 py-3 text-sm text-[var(--text-primary)]">
              {t.dashboard.windowing.serviceWindowHint}
            </div>
          )}
        </section>

        <section className={sectionCard()}>
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-emerald-300" />
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">{copy.multiIndex}</h3>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {multiIndices &&
              Object.values(multiIndices).map((indexData) => (
                <div
                  key={indexData.index_name}
                  className="rounded-[22px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4"
                >
                  <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    {indexData.index_name}
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
                    {formatNumber(indexData.mean, 3)}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-[var(--text-secondary)]">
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
  t,
  language,
  weatherData,
  weatherStats,
  cropCalendar,
  fieldBenchmarks,
  benchmarkSummary,
  weatherMetadata,
  field,
  locale,
  onExportReport,
}: {
  t: Translation;
  language: "ru" | "kk" | "en";
  weatherData: WeatherDay[] | null;
  weatherStats: WeatherStats | null;
  cropCalendar: CropCalendarItem[];
  fieldBenchmarks: FieldBenchmark[];
  benchmarkSummary: BenchmarkSummary;
  weatherMetadata?: WeatherResponse["metadata"] | null;
  field: FieldPolygon | null;
  locale: string;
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
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">{copy.conditions}</h3>
          </div>
          {weatherStats ? (
            <div className="mt-4 space-y-4">
              <div className="rounded-[24px] border border-sky-300/15 bg-sky-400/10 p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-[0.18em] text-[var(--accent-strong)]">
                      {copy.conditions}
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <span className="text-4xl">
                        {weatherStats.dominantWeather?.icon ?? "🌤️"}
                      </span>
                      <div>
                        <div className="text-xl font-semibold text-[var(--text-primary)]">
                          {weatherStats.dominantWeather?.description ?? "—"}
                        </div>
                        <div className="mt-1 text-sm text-[var(--text-secondary)]">
                          {weatherMetadata?.requested_window
                            ? formatWindow(
                                {
                                  start: weatherMetadata.requested_window.start_date,
                                  end: weatherMetadata.requested_window.end_date,
                                },
                                locale
                              )
                            : "—"}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 md:min-w-[15rem]">
                    <div className="rounded-[18px] border border-[var(--border-color)] bg-[var(--surface)] px-4 py-3">
                      <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                        Temp
                      </div>
                      <div className="mt-2 text-lg font-semibold text-[var(--text-primary)]">
                        {weatherStats.avgTempMax}° / {weatherStats.avgTempMin}°
                      </div>
                    </div>
                    <div className="rounded-[18px] border border-[var(--border-color)] bg-[var(--surface)] px-4 py-3">
                      <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                        Rain
                      </div>
                      <div className="mt-2 text-lg font-semibold text-[var(--text-primary)]">
                        {weatherStats.totalPrecipitation} mm
                      </div>
                    </div>
                    <div className="rounded-[18px] border border-[var(--border-color)] bg-[var(--surface)] px-4 py-3">
                      <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                        Peak rain
                      </div>
                      <div className="mt-2 text-lg font-semibold text-[var(--text-primary)]">
                        {weatherStats.maxPrecipitationDay} mm
                      </div>
                    </div>
                    <div className="rounded-[18px] border border-[var(--border-color)] bg-[var(--surface)] px-4 py-3">
                      <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                        Wind
                      </div>
                      <div className="mt-2 text-lg font-semibold text-[var(--text-primary)]">
                        {weatherStats.avgWindSpeed} km/h
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-[22px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
                  <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    Avg day / night
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
                    {weatherStats.avgTempMax}° / {weatherStats.avgTempMin}°
                  </div>
                </div>
                <div className="rounded-[22px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
                  <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    Hottest day
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
                    {weatherStats.hottestDay}°
                  </div>
                </div>
                <div className="rounded-[22px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
                  <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    Avg wind
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
                    {weatherStats.avgWindSpeed} km/h
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-[22px] border border-dashed border-[var(--border-color)] bg-[var(--surface-soft)] p-4 text-sm text-[var(--text-secondary)]">
              Weather analytics will appear after the weather sync finishes.
            </div>
          )}

          {weatherMetadata?.timezone && (
            <div className="mt-4 rounded-[20px] border border-[var(--border-color)] bg-[var(--surface-soft)] px-4 py-3 text-sm text-[var(--text-secondary)]">
              <div className="font-semibold text-[var(--text-primary)]">
                {weatherMetadata.timezone}
                {weatherMetadata.timezone_abbreviation
                  ? ` (${weatherMetadata.timezone_abbreviation})`
                  : ""}
              </div>
              {weatherMetadata.source && (
                <div className="mt-1 text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  {weatherMetadata.source}
                </div>
              )}
              {weatherMetadata.requested_window && (
                <div className="mt-1 text-xs text-[var(--text-secondary)]">
                  Requested:{" "}
                  {formatWindow(
                    {
                      start: weatherMetadata.requested_window.start_date,
                      end: weatherMetadata.requested_window.end_date,
                    },
                    locale
                  )}
                </div>
              )}
              {weatherMetadata.effective_window && (
                <div className="mt-1 text-xs text-[var(--text-secondary)]">
                  Available:{" "}
                  {formatWindow(
                    {
                      start: weatherMetadata.effective_window.start_date,
                      end: weatherMetadata.effective_window.end_date,
                    },
                    locale
                  )}
                </div>
              )}
              {weatherMetadata.coverage_note && (
                <div className="mt-2 text-xs text-[var(--text-primary)]">
                  {weatherMetadata.coverage_note}
                </div>
              )}
            </div>
          )}

          {weatherData && weatherData.length > 0 && (
            <div className="mt-4">
              <div className="mb-3 text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Daily weather strip
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {weatherData.slice(0, 6).map((day) => (
                  <div
                    key={day.date}
                    className="rounded-[22px] border border-[var(--border-color)] bg-[var(--surface-soft)] px-4 py-4 text-sm text-[var(--text-primary)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                          {formatShortDate(day.date, locale)}
                        </div>
                        <div className="mt-2 text-lg font-semibold text-[var(--text-primary)]">
                          {day.tempMax}° / {day.tempMin}°
                        </div>
                      </div>
                      <div className="text-2xl">
                        {day.weathercode && WeatherCodes[day.weathercode]
                          ? WeatherCodes[day.weathercode].icon
                          : "•"}
                      </div>
                    </div>
                    <div className="mt-4 space-y-2 text-xs text-[var(--text-secondary)]">
                      <div className="flex items-center justify-between gap-3">
                        <span>Rain</span>
                        <span>{day.precipitation} mm</span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span>Wind</span>
                        <span>{day.windSpeed} km/h</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className={sectionCard()}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-emerald-300" />
              <div>
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">{copy.cropCalendar}</h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {t.dashboard.operationsContext.cropPlan}
                </p>
              </div>
            </div>
            <button
              onClick={onExportReport}
              className="rounded-full border border-[var(--border-color)] bg-[var(--surface-soft)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-primary)] transition hover:bg-[var(--surface)]"
            >
              {copy.exportReport}
            </button>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[20px] border border-[var(--border-color)] bg-[var(--surface-soft)] px-4 py-3">
              <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {t.dashboard.fieldInfo.crop}
              </div>
              <div className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                {formatFieldCrop(field, t)}
              </div>
            </div>
            <div className="rounded-[20px] border border-[var(--border-color)] bg-[var(--surface-soft)] px-4 py-3">
              <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {t.dashboard.fieldInfo.season}
              </div>
              <div className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                {formatFieldSeason(field, t)}
              </div>
            </div>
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
                  <div className="rounded-full border border-[var(--border-color)] bg-[var(--surface)] px-3 py-1 text-xs uppercase tracking-[0.16em] text-[var(--text-primary)]">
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
          <div>
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">{copy.benchmarks}</h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {benchmarkSummary.mode === "comparable"
                ? t.dashboard.operationsContext.benchmarkComparable
                : t.dashboard.operationsContext.benchmarkRaw}
            </p>
          </div>
        </div>
        {benchmarkSummary.hasMixedContext && (
          <div className="mt-4 rounded-[20px] border border-amber-300/25 bg-amber-400/10 px-4 py-3 text-sm text-[var(--text-primary)]">
            {t.dashboard.operationsContext.benchmarkMixed}
            {benchmarkSummary.mode === "comparable" && benchmarkSummary.excludedCount > 0
              ? ` ${t.dashboard.operationsContext.benchmarkFiltered}`
              : ""}
          </div>
        )}
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {fieldBenchmarks.map((field) => (
            <div
              key={field.id}
              className={`rounded-[22px] border p-4 ${
                field.isCurrent
                  ? "border-emerald-300/25 bg-emerald-400/10"
                  : "border-[var(--border-color)] bg-[var(--surface-soft)]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    {field.isCurrent ? copy.currentLeader : copy.otherFields}
                  </div>
                  <div className="mt-2 text-lg font-semibold text-[var(--text-primary)]">
                    {field.name}
                  </div>
                </div>
                <div className="rounded-full border border-[var(--border-color)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)]">
                  #{field.rank}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full border border-[var(--border-color)] bg-[var(--surface)] px-3 py-1 text-[var(--text-primary)]">
                  {formatFieldCrop(field, t)}
                </span>
                <span className="rounded-full border border-[var(--border-color)] bg-[var(--surface)] px-3 py-1 text-[var(--text-secondary)]">
                  {formatFieldSeason(field, t)}
                </span>
              </div>
              <div className="mt-5 text-3xl font-semibold text-[var(--text-primary)]">
                {field.mean.toFixed(3)}
              </div>
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
