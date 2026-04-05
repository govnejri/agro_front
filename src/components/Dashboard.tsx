import React, { startTransition, useEffect, useMemo, useState } from "react";
import { useApp } from "../context/useApp";
import { apiService } from "../services/api";
import {
  AIFieldAnalysisResponse,
  FieldPolygon,
  MultiIndexResponse,
  NDVIStatsResponse,
  ZoneStat,
} from "../types/api";
import {
  WeatherDay,
  WeatherCodes,
  convertOpenMeteoWeatherData,
} from "../types/weather";
import {
  addDays,
  formatDate,
  getDaysDifference,
  parseDate,
} from "../utils/date";
import {
  AlertItem,
  ComparisonInsight,
  CropCalendarItem,
  CurrentOverviewSection,
  DashboardActions,
  DashboardDateControls,
  DashboardHero,
  DashboardModeSelector,
  EmptyDashboardState,
  FieldBenchmark,
  NDVIAnalysis,
  NDVIHistoryPoint,
  OperationsSection,
  TrendIntelligenceSection,
  WeatherStats,
} from "./dashboard/DashboardPanels";

type AnalysisMode = "current" | "trend" | "comparison";

function getLocale(language: "ru" | "kk" | "en") {
  if (language === "ru") return "ru-RU";
  if (language === "kk") return "kk-KZ";
  return "en-US";
}

function formatMetric(value: number | null | undefined, digits = 3) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return value.toFixed(digits);
}

function getHealthPalette(mean: number) {
  if (mean >= 0.8) {
    return {
      vegetationHealth: "excellent" as const,
      healthColor: "text-emerald-300",
      healthIcon: "🌿",
    };
  }
  if (mean >= 0.6) {
    return {
      vegetationHealth: "good" as const,
      healthColor: "text-lime-300",
      healthIcon: "🌱",
    };
  }
  if (mean >= 0.4) {
    return {
      vegetationHealth: "fair" as const,
      healthColor: "text-amber-300",
      healthIcon: "🌾",
    };
  }
  if (mean >= 0.2) {
    return {
      vegetationHealth: "poor" as const,
      healthColor: "text-orange-300",
      healthIcon: "🍂",
    };
  }
  return {
    vegetationHealth: "critical" as const,
    healthColor: "text-red-300",
    healthIcon: "🥀",
  };
}

function buildTrend(mean: number, std: number): Pick<NDVIAnalysis, "trend" | "trendIcon" | "trendColor"> {
  if (std < 0.1) {
    return {
      trend: "stable",
      trendIcon: "➡️",
      trendColor: "text-sky-300",
    };
  }
  if (mean > 0.5) {
    return {
      trend: "improving",
      trendIcon: "📈",
      trendColor: "text-emerald-300",
    };
  }
  return {
    trend: "declining",
    trendIcon: "📉",
    trendColor: "text-red-300",
  };
}

const aiCopy = {
  ru: {
    title: "AI агроном",
    subtitle:
      "LLM суммирует спутниковые, погодные и зональные сигналы в понятный список действий.",
    run: "Сгенерировать AI-анализ",
    auth: "AI-анализ доступен после входа в аккаунт.",
    waitForData: "Сначала запустите NDVI-анализ, чтобы передать модели реальные полевые данные.",
    loading: "Готовим объяснение...",
    priorities: "Приоритеты",
    risks: "Риски",
    opportunities: "Возможности",
    inspection: "Что проверить в поле",
  },
  kk: {
    title: "AI агроном",
    subtitle:
      "LLM спутниктік, ауа райы және аймақтық сигналдарды түсінікті әрекет жоспарына айналдырады.",
    run: "AI талдауын жасау",
    auth: "AI талдауы аккаунтқа кіргеннен кейін қолжетімді.",
    waitForData: "Алдымен NDVI талдауын іске қосып, модельге нақты алқап деректерін беріңіз.",
    loading: "Түсіндірме дайындалуда...",
    priorities: "Басты приоритеттер",
    risks: "Қауіптер",
    opportunities: "Мүмкіндіктер",
    inspection: "Алқапта тексеру",
  },
  en: {
    title: "AI agronomist",
    subtitle:
      "The LLM turns satellite, weather, and zoning signals into a clean action-oriented readout.",
    run: "Generate AI analysis",
    auth: "AI analysis becomes available once you sign into an account.",
    waitForData: "Run the NDVI analysis first so the model receives real field data.",
    loading: "Preparing agronomic explanation...",
    priorities: "Priorities",
    risks: "Risks",
    opportunities: "Opportunities",
    inspection: "Inspection points",
  },
} as const;

function AIAgronomistPanel({
  language,
  canRun,
  isSignedIn,
  isLoading,
  analysis,
  onRun,
}: {
  language: "ru" | "kk" | "en";
  canRun: boolean;
  isSignedIn: boolean;
  isLoading: boolean;
  analysis: AIFieldAnalysisResponse | null;
  onRun: () => void;
}) {
  const copy = aiCopy[language];

  return (
    <section className="dd-dashboard-card rounded-[28px] p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-emerald-200/70">
            {copy.title}
          </p>
          <h3 className="mt-2 text-2xl font-semibold text-white">{copy.title}</h3>
          <p className="mt-2 max-w-3xl text-sm text-slate-300">{copy.subtitle}</p>
        </div>
        <button
          onClick={onRun}
          disabled={!canRun || isLoading}
          className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? copy.loading : copy.run}
        </button>
      </div>

      {!canRun && (
        <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-3 text-sm text-slate-300">
          {isSignedIn ? copy.waitForData : copy.auth}
        </div>
      )}

      {analysis && (
        <div className="mt-5 grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-4">
            <div className="rounded-[24px] border border-white/10 bg-slate-950/35 p-5">
              <p className="text-sm leading-7 text-slate-100">
                {analysis.analysis.executive_summary}
              </p>
              <p className="mt-4 text-sm leading-7 text-slate-300">
                {analysis.analysis.narrative}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            {[
              { title: copy.priorities, items: analysis.analysis.priorities },
              { title: copy.risks, items: analysis.analysis.risks },
              { title: copy.opportunities, items: analysis.analysis.opportunities },
              { title: copy.inspection, items: analysis.analysis.inspection_points },
            ].map((section) => (
              <div
                key={section.title}
                className="rounded-[24px] border border-white/10 bg-slate-950/35 p-4"
              >
                <h4 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-200">
                  {section.title}
                </h4>
                <div className="mt-3 space-y-2">
                  {section.items.length > 0 ? (
                    section.items.map((item) => (
                      <div key={item} className="flex items-start gap-2 text-sm text-slate-300">
                        <span className="mt-1 h-2 w-2 rounded-full bg-emerald-300" />
                        <span>{item}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-sm text-slate-500">—</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function Dashboard() {
  const { state, dispatch, t } = useApp();
  const [startDate, setStartDate] = useState(formatDate(addDays(new Date(), -30)));
  const [endDate, setEndDate] = useState(formatDate(new Date()));
  const [ndviHistory, setNdviHistory] = useState<NDVIHistoryPoint[]>([]);
  const [currentNDVIAnalysis, setCurrentNDVIAnalysis] = useState<NDVIAnalysis | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherDay[] | null>(null);
  const [multiIndices, setMultiIndices] = useState<MultiIndexResponse["indices"] | null>(null);
  const [zones, setZones] = useState<ZoneStat[]>([]);
  const [comparison, setComparison] = useState<ComparisonInsight | null>(null);
  const [fieldBenchmarks, setFieldBenchmarks] = useState<FieldBenchmark[]>([]);
  const [aiAnalysis, setAiAnalysis] = useState<AIFieldAnalysisResponse | null>(null);
  const [isLoadingNDVI, setIsLoadingNDVI] = useState(false);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [selectedAnalysisMode, setSelectedAnalysisMode] =
    useState<AnalysisMode>("current");
  const [showMobileControls, setShowMobileControls] = useState(false);

  const locale = getLocale(state.language);
  const dateRangeDays = getDaysDifference(parseDate(startDate), parseDate(endDate));
  const isValidDateRange = dateRangeDays >= 1 && dateRangeDays <= 365;

  useEffect(() => {
    if (!state.currentField) {
      dispatch({
        type: "SET_ERROR",
        payload: t.dashboard.errors.noField,
      });
    } else {
      dispatch({ type: "SET_ERROR", payload: null });
    }
  }, [dispatch, state.currentField, t.dashboard.errors.noField]);

  const generateRecommendations = (
    health: NDVIAnalysis["vegetationHealth"],
    trend: NDVIAnalysis["trend"],
    std: number
  ): string[] => {
    const recommendations: string[] = [];

    if (health === "critical" || health === "poor") {
      recommendations.push(t.dashboard.recommendations.soilTesting);
      recommendations.push(t.dashboard.recommendations.irrigationCheck);
      recommendations.push(t.dashboard.recommendations.pestCheck);
    }

    if (trend === "declining") {
      recommendations.push(t.dashboard.recommendations.weatherMonitoring);
      recommendations.push(t.dashboard.recommendations.fertilizationAdjust);
      recommendations.push(t.dashboard.recommendations.increaseMonitoring);
    }

    if (std > 0.2) {
      recommendations.push(t.dashboard.recommendations.zoneManagement);
      recommendations.push(t.dashboard.recommendations.investigateLowAreas);
    }

    if (health === "excellent" && trend === "improving") {
      recommendations.push(t.dashboard.recommendations.maintainPractices);
      recommendations.push(t.dashboard.recommendations.documentStrategies);
    }

    if (health === "fair") {
      recommendations.push(t.dashboard.recommendations.targetedNutrients);
      recommendations.push(t.dashboard.recommendations.waterManagement);
    }

    return recommendations.length > 0
      ? recommendations
      : [t.dashboard.recommendations.continueMonitoring];
  };

  const analyzeNDVIStats = (stats: NDVIStatsResponse): NDVIAnalysis => {
    const mean = stats.mean || 0;
    const min = stats.min || 0;
    const max = stats.max || 0;
    const std = stats.std || 0;
    const healthInfo = getHealthPalette(mean);
    const trendInfo = buildTrend(mean, std);

    return {
      averageNDVI: Math.round(mean * 1000) / 1000,
      minNDVI: Math.round(min * 1000) / 1000,
      maxNDVI: Math.round(max * 1000) / 1000,
      stdNDVI: Math.round(std * 1000) / 1000,
      ...healthInfo,
      ...trendInfo,
      recommendations: generateRecommendations(
        healthInfo.vegetationHealth,
        trendInfo.trend,
        std
      ),
    };
  };

  const buildComparisonWindow = () => {
    const start = parseDate(startDate);
    const end = parseDate(endDate);
    const periodLength = Math.max(1, getDaysDifference(start, end));
    const baselineEnd = addDays(start, -1);
    const baselineStart = addDays(baselineEnd, -periodLength);

    return {
      baseline_start_date: formatDate(baselineStart),
      baseline_end_date: formatDate(baselineEnd),
      comparison_start_date: startDate,
      comparison_end_date: endDate,
    };
  };

  const loadFieldBenchmarks = async (currentField: FieldPolygon) => {
    const fields = state.savedFields
      .filter((field) => field.geometry?.[0]?.length)
      .slice(0, 6);

    const results = await Promise.allSettled(
      fields.map(async (field) => {
        const stats = await apiService.getNDVIStats({
          geometry: field.geometry,
          start_date: startDate,
          end_date: endDate,
        });
        return {
          id: field.id,
          name: field.name,
          mean: stats.mean ?? 0,
          isCurrent: field.id === currentField.id,
        };
      })
    );

    const normalized = results
      .filter(
        (result): result is PromiseFulfilledResult<{
          id: string;
          name: string;
          mean: number;
          isCurrent: boolean;
        }> => result.status === "fulfilled"
      )
      .map((result) => result.value)
      .sort((left, right) => right.mean - left.mean)
      .map((item, index) => ({
        ...item,
        rank: index + 1,
      }));

    setFieldBenchmarks(normalized);
  };

  const loadNDVIAnalytics = async () => {
    if (!state.currentField || !isValidDateRange) return;

    setIsLoadingNDVI(true);
    setAiAnalysis(null);
    dispatch({ type: "SET_ERROR", payload: null });

    try {
      const comparisonWindow = buildComparisonWindow();
      const samples = Math.max(4, Math.min(6, Math.ceil(dateRangeDays / 14) + 2));
      const [timeseriesResponse, multiIndexResponse, zonesResponse, comparisonResponse] =
        await Promise.all([
          apiService.getNDVITimeseries({
            geometry: state.currentField.geometry,
            start_date: startDate,
            end_date: endDate,
            samples,
          }),
          apiService.getMultiIndices({
            geometry: state.currentField.geometry,
            start_date: startDate,
            end_date: endDate,
          }),
          apiService.getZones({
            geometry: state.currentField.geometry,
            start_date: startDate,
            end_date: endDate,
          }),
          apiService.getComparison({
            geometry: state.currentField.geometry,
            ...comparisonWindow,
          }),
        ]);

      const history: NDVIHistoryPoint[] = timeseriesResponse.data.map((point) => {
        const statsResponse: NDVIStatsResponse = {
          mean: point.mean,
          min: point.min,
          max: point.max,
          std: point.std,
        };

        return {
          date: point.date,
          stats: statsResponse,
          analysis: analyzeNDVIStats(statsResponse),
        };
      });

      startTransition(() => {
        setNdviHistory(history);
        setCurrentNDVIAnalysis(
          history.length > 0 ? history[history.length - 1].analysis || null : null
        );
        setMultiIndices(multiIndexResponse.indices);
        setZones(zonesResponse.zones);
        setComparison({
          baselineMean: comparisonResponse.baseline_mean,
          comparisonMean: comparisonResponse.comparison_mean,
          deltaMean: comparisonResponse.delta_mean,
          changePercent: comparisonResponse.change_percent,
          classification: comparisonResponse.classification,
          tileUrl: comparisonResponse.tile_url,
        });
      });

      void loadFieldBenchmarks(state.currentField);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unknown error";
      dispatch({
        type: "SET_ERROR",
        payload: `${t.dashboard.errors.ndviError}: ${message}`,
      });
      setNdviHistory([]);
      setCurrentNDVIAnalysis(null);
      setMultiIndices(null);
      setZones([]);
      setComparison(null);
    } finally {
      setIsLoadingNDVI(false);
    }
  };

  const loadAIInsights = async () => {
    if (
      !state.currentField ||
      !currentNDVIAnalysis ||
      !state.authToken ||
      !state.currentUser
    ) {
      return;
    }

    setIsLoadingAI(true);
    dispatch({ type: "SET_ERROR", payload: null });

    try {
      const response = await apiService.getFieldAIAnalysis({
        field_id: state.currentField.user_id ? state.currentField.id : undefined,
        field_name: state.currentField.name,
        language: state.language,
        date_window: `${startDate} → ${endDate}`,
        ndvi_summary: currentNDVIAnalysis,
        zones,
        weather_summary: weatherStats,
        multi_indices: multiIndices,
        comparison,
        alerts: alerts.map((item) => `${item.title}: ${item.description}`),
      });
      setAiAnalysis(response);
    } catch (unknownError) {
      const message =
        unknownError instanceof Error ? unknownError.message : "AI analysis failed";
      dispatch({
        type: "SET_ERROR",
        payload: message,
      });
    } finally {
      setIsLoadingAI(false);
    }
  };

  const loadWeatherAnalytics = async () => {
    if (!state.currentField) return;

    setIsLoadingWeather(true);
    dispatch({ type: "SET_ERROR", payload: null });

    try {
      const [lat, lon] = state.currentField.center;
      const today = new Date();
      const selectedEndDate = parseDate(endDate);

      const response =
        selectedEndDate > today
          ? await apiService.getWeatherForecast({
              lat,
              lon,
              forecast_days: Math.min(
                16,
                Math.ceil(
                  (selectedEndDate.getTime() - today.getTime()) /
                    (1000 * 60 * 60 * 24)
                )
              ),
            })
          : await apiService.getWeatherData({
              lat,
              lon,
              start_date: startDate,
              end_date: endDate,
            });

      setWeatherData(convertOpenMeteoWeatherData(response));
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unknown error";
      dispatch({
        type: "SET_ERROR",
        payload: `${t.dashboard.errors.weatherError}: ${message}`,
      });
      setWeatherData(null);
    } finally {
      setIsLoadingWeather(false);
    }
  };

  const weatherStats = useMemo<WeatherStats | null>(() => {
    if (!weatherData || weatherData.length === 0) return null;

    const avgTempMax =
      weatherData.reduce((sum, day) => sum + day.tempMax, 0) / weatherData.length;
    const avgTempMin =
      weatherData.reduce((sum, day) => sum + day.tempMin, 0) / weatherData.length;
    const totalPrecipitation = weatherData.reduce(
      (sum, day) => sum + day.precipitation,
      0
    );
    const avgWindSpeed =
      weatherData.reduce((sum, day) => sum + day.windSpeed, 0) / weatherData.length;

    const weatherCodes = weatherData
      .filter((day) => day.weathercode !== null)
      .map((day) => day.weathercode as number);
    let dominantWeatherCode: number | null = null;
    if (weatherCodes.length > 0) {
      const grouped = weatherCodes.reduce((acc, code) => {
        acc[code] = (acc[code] || 0) + 1;
        return acc;
      }, {} as Record<number, number>);
      dominantWeatherCode = parseInt(
        Object.entries(grouped).sort(([, left], [, right]) => right - left)[0][0],
        10
      );
    }

    return {
      avgTempMax: Math.round(avgTempMax * 10) / 10,
      avgTempMin: Math.round(avgTempMin * 10) / 10,
      totalPrecipitation: Math.round(totalPrecipitation * 10) / 10,
      avgWindSpeed: Math.round(avgWindSpeed * 10) / 10,
      dominantWeather: dominantWeatherCode ? WeatherCodes[dominantWeatherCode] : null,
    };
  }, [weatherData]);

  const alerts = useMemo<AlertItem[]>(() => {
    const nextAlerts: AlertItem[] = [];
    const criticalZone = zones.find((zone) => zone.label === "critical");
    const stressedZone = zones.find((zone) => zone.label === "stressed");

    if (comparison?.changePercent !== null && comparison?.changePercent !== undefined) {
      if (comparison.changePercent <= -12) {
        nextAlerts.push({
          id: "ndvi-drop",
          severity: "high",
          title:
            state.language === "ru"
              ? "Резкое падение NDVI"
              : state.language === "kk"
              ? "NDVI күрт төмендеді"
              : "Sharp NDVI drop",
          description:
            state.language === "ru"
              ? "Поле теряет вегетационную активность по сравнению с базовым окном."
              : state.language === "kk"
              ? "Алқап базалық кезеңмен салыстырғанда әлсіреп тұр."
              : "The field is losing vegetation strength against the baseline window.",
          value: `${comparison.changePercent.toFixed(1)}%`,
        });
      } else if (comparison.changePercent >= 8) {
        nextAlerts.push({
          id: "ndvi-rise",
          severity: "positive",
          title:
            state.language === "ru"
              ? "Рост вегетации"
              : state.language === "kk"
              ? "Вегетация өсімі"
              : "Vegetation gain",
          description:
            state.language === "ru"
              ? "Текущий период выглядит сильнее базового окна."
              : state.language === "kk"
              ? "Ағымдағы кезең базалық терезеден мықтырақ көрінеді."
              : "The current window is outperforming the baseline.",
          value: `${comparison.changePercent.toFixed(1)}%`,
        });
      }
    }

    if (criticalZone && criticalZone.percentage >= 12) {
      nextAlerts.push({
        id: "critical-zone",
        severity: "high",
        title:
          state.language === "ru"
            ? "Критическая зона расширилась"
            : state.language === "kk"
            ? "Сыни аймақ үлкейді"
            : "Critical zone expanded",
        description:
          state.language === "ru"
            ? "Сильный участок стресса требует приоритетного осмотра на местности."
            : state.language === "kk"
            ? "Стресстегі бөлікке далалық тексеру қажет."
            : "A stressed block now needs a field inspection priority.",
        value: `${criticalZone.percentage.toFixed(1)}%`,
      });
    } else if (stressedZone && stressedZone.percentage >= 20) {
      nextAlerts.push({
        id: "stress-zone",
        severity: "medium",
        title:
          state.language === "ru"
            ? "Есть зона стресса"
            : state.language === "kk"
            ? "Стресс аймағы бар"
            : "Stress zone detected",
        description:
          state.language === "ru"
            ? "Стоит проверить локальные причины: вода, питание или вредители."
            : state.language === "kk"
            ? "Су, қорек немесе зиянкес факторларын тексеріңіз."
            : "Check localized water, nutrition, or pest factors.",
        value: `${stressedZone.percentage.toFixed(1)}%`,
      });
    }

    if (weatherStats) {
      if (weatherStats.avgTempMax >= 28 && weatherStats.totalPrecipitation < 6) {
        nextAlerts.push({
          id: "dry-heat",
          severity: "medium",
          title:
            state.language === "ru"
              ? "Риск сухого теплового стресса"
              : state.language === "kk"
              ? "Құрғақ ыстық стресі қаупі"
              : "Dry heat stress risk",
          description:
            state.language === "ru"
              ? "Высокая температура идёт вместе с дефицитом осадков."
              : state.language === "kk"
              ? "Жоғары температура жауын аздығымен бірге жүр."
              : "High temperatures are pairing with low rainfall.",
          value: `${weatherStats.avgTempMax}°C`,
        });
      }
      if (weatherStats.avgTempMin <= 2) {
        nextAlerts.push({
          id: "cold-risk",
          severity: "medium",
          title:
            state.language === "ru"
              ? "Похолодание"
              : state.language === "kk"
              ? "Суық қаупі"
              : "Cold snap risk",
          description:
            state.language === "ru"
              ? "Минимальные температуры близки к стрессовому порогу."
              : state.language === "kk"
              ? "Минималды температура стресс шегіне жақын."
              : "Minimum temperatures are approaching a crop stress threshold.",
          value: `${weatherStats.avgTempMin}°C`,
        });
      }
    }

    if (nextAlerts.length === 0) {
      nextAlerts.push({
        id: "stable",
        severity: "positive",
        title:
          state.language === "ru"
            ? "Сигналы стабильны"
            : state.language === "kk"
            ? "Сигналдар тұрақты"
            : "Signals are stable",
        description:
          state.language === "ru"
            ? "Критичных отклонений по индексу, зонам и погоде не обнаружено."
            : state.language === "kk"
            ? "Индекс, аймақ және ауа райы бойынша сыни ауытқу байқалмады."
            : "No critical deviations were found across index, zones, and weather.",
      });
    }

    return nextAlerts;
  }, [comparison, state.language, weatherStats, zones]);

  const cropCalendar = useMemo<CropCalendarItem[]>(() => {
    const month = parseDate(endDate).getMonth();
    const items = [
      {
        id: "prep",
        title:
          state.language === "ru"
            ? "Подготовка почвы"
            : state.language === "kk"
            ? "Топырақ дайындау"
            : "Soil preparation",
        months:
          state.language === "ru"
            ? "Март - апрель"
            : state.language === "kk"
            ? "Наурыз - сәуір"
            : "Mar - Apr",
        note:
          state.language === "ru"
            ? "Проверка влаги, структуры и стартового питания."
            : state.language === "kk"
            ? "Ылғал, құрылым және бастапқы қоректі тексеру."
            : "Check moisture, structure, and starter nutrition.",
      },
      {
        id: "emergence",
        title:
          state.language === "ru"
            ? "Всходы и ранний рост"
            : state.language === "kk"
            ? "Көктеу және ерте өсу"
            : "Emergence and early growth",
        months:
          state.language === "ru"
            ? "Май - июнь"
            : state.language === "kk"
            ? "Мамыр - маусым"
            : "May - Jun",
        note:
          state.language === "ru"
            ? "Контроль плотности, ранних стрессов и засорённости."
            : state.language === "kk"
            ? "Тығыздық, ерте стресс және арамшөпті бақылау."
            : "Track stand density, early stress, and weed pressure.",
      },
      {
        id: "canopy",
        title:
          state.language === "ru"
            ? "Активная вегетация"
            : state.language === "kk"
            ? "Белсенді вегетация"
            : "Peak canopy growth",
        months:
          state.language === "ru"
            ? "Июль - август"
            : state.language === "kk"
            ? "Шілде - тамыз"
            : "Jul - Aug",
        note:
          state.language === "ru"
            ? "Смотрите на зоны стресса, темп роста и влагу."
            : state.language === "kk"
            ? "Стресс аймақтары, өсу қарқыны және ылғалға қараңыз."
            : "Focus on stress zones, growth rate, and water balance.",
      },
      {
        id: "harvest",
        title:
          state.language === "ru"
            ? "Созревание и уборка"
            : state.language === "kk"
            ? "Пісу және жинау"
            : "Maturity and harvest",
        months:
          state.language === "ru"
            ? "Сентябрь - октябрь"
            : state.language === "kk"
            ? "Қыркүйек - қазан"
            : "Sep - Oct",
        note:
          state.language === "ru"
            ? "Сравнивайте зрелость участков и готовьте технику."
            : state.language === "kk"
            ? "Аймақтардың пісуін салыстырып, техниканы дайындаңыз."
            : "Compare maturity blocks and prepare logistics.",
      },
    ];

    return items.map((item, index) => {
      const status =
        month >= index * 2 + 2 && month <= index * 2 + 3
          ? "current"
          : month > index * 2 + 3
          ? "completed"
          : "upcoming";
      return { ...item, status } as CropCalendarItem;
    });
  }, [endDate, state.language]);

  const dominantZone = useMemo(() => {
    if (zones.length === 0) return null;
    return [...zones].sort((left, right) => right.percentage - left.percentage)[0];
  }, [zones]);

  const exportReport = () => {
    if (!state.currentField) return;

    const reportWindow = window.open("", "_blank", "noopener,noreferrer,width=1040,height=900");
    if (!reportWindow) return;

    const alertsMarkup = alerts
      .map(
        (alert) =>
          `<li><strong>${alert.title}</strong>: ${alert.description}${
            alert.value ? ` (${alert.value})` : ""
          }</li>`
      )
      .join("");

    const zonesMarkup = zones
      .map(
        (zone) =>
          `<tr><td>${zone.label}</td><td>${zone.percentage.toFixed(
            1
          )}%</td><td>${zone.area_ha.toFixed(2)} ha</td></tr>`
      )
      .join("");

    const fieldsMarkup = fieldBenchmarks
      .map(
        (field) =>
          `<tr><td>#${field.rank}</td><td>${field.name}</td><td>${field.mean.toFixed(
            3
          )}</td></tr>`
      )
      .join("");

    reportWindow.document.write(`
      <html>
        <head>
          <title>DeepDala Report</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 32px; color: #0f172a; }
            h1, h2 { margin: 0 0 12px; }
            section { margin: 24px 0; }
            .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
            .card { border: 1px solid #cbd5e1; border-radius: 16px; padding: 16px; }
            table { width: 100%; border-collapse: collapse; }
            td, th { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
            ul { padding-left: 20px; }
          </style>
        </head>
        <body>
          <h1>DeepDala Field Report</h1>
          <p>${state.currentField.name}</p>
          <p>Window: ${startDate} - ${endDate}</p>
          <section class="grid">
            <div class="card"><h2>Mean NDVI</h2><p>${formatMetric(
              currentNDVIAnalysis?.averageNDVI
            )}</p></div>
            <div class="card"><h2>Delta</h2><p>${formatMetric(
              comparison?.deltaMean
            )}</p></div>
            <div class="card"><h2>Top zone</h2><p>${dominantZone?.label || "—"}</p></div>
          </section>
          <section>
            <h2>Alerts</h2>
            <ul>${alertsMarkup}</ul>
          </section>
          <section>
            <h2>Zone mix</h2>
            <table><thead><tr><th>Zone</th><th>Share</th><th>Area</th></tr></thead><tbody>${zonesMarkup}</tbody></table>
          </section>
          <section>
            <h2>Field comparison</h2>
            <table><thead><tr><th>Rank</th><th>Field</th><th>Mean NDVI</th></tr></thead><tbody>${fieldsMarkup}</tbody></table>
          </section>
        </body>
      </html>
    `);
    reportWindow.document.close();
    reportWindow.focus();
    reportWindow.print();
  };

  const rateLimitInfo = apiService.getRateLimitInfo();

  return (
    <div className="dd-dashboard h-full overflow-y-auto pb-28 md:pb-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-4 md:px-6 md:py-6">
        <DashboardHero
          t={t}
          language={state.language}
          currentNDVIAnalysis={currentNDVIAnalysis}
          comparison={comparison}
          dominantZone={dominantZone}
          field={state.currentField}
        />

        <DashboardModeSelector
          t={t}
          selectedMode={selectedAnalysisMode}
          onSelectMode={setSelectedAnalysisMode}
        />

        <DashboardDateControls
          t={t}
          startDate={startDate}
          endDate={endDate}
          dateRangeDays={dateRangeDays}
          isValidDateRange={isValidDateRange}
          showMobileControls={showMobileControls}
          onToggleMobileControls={() => setShowMobileControls((value) => !value)}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
          onPresetSelect={(days) => {
            const end = new Date();
            const start = addDays(end, -days);
            setEndDate(formatDate(end));
            setStartDate(formatDate(start));
          }}
        />

        <DashboardActions
          t={t}
          language={state.language}
          showMobileControls={showMobileControls}
          onAnalyzeNDVI={loadNDVIAnalytics}
          onLoadWeather={loadWeatherAnalytics}
          onExportReport={exportReport}
          stateFieldExists={Boolean(state.currentField)}
          isValidDateRange={isValidDateRange}
          isLoadingNDVI={isLoadingNDVI}
          isLoadingWeather={isLoadingWeather}
        />

        <AIAgronomistPanel
          language={state.language}
          canRun={Boolean(state.authToken && state.currentUser && currentNDVIAnalysis)}
          isSignedIn={Boolean(state.authToken && state.currentUser)}
          isLoading={isLoadingAI}
          analysis={aiAnalysis}
          onRun={loadAIInsights}
        />

        {state.error && (
          <div className="rounded-[24px] border border-red-300/20 bg-red-500/10 px-5 py-4 text-sm text-red-100">
            {state.error}
          </div>
        )}

        {rateLimitInfo && (
          <div className="rounded-[24px] border border-white/10 bg-white/6 px-5 py-4 text-sm text-slate-200">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <span>{t.dashboard.rateLimitStatus}</span>
              <span>
                {rateLimitInfo.remaining} / {rateLimitInfo.limit}{" "}
                {t.dashboard.requestsRemaining}
              </span>
            </div>
          </div>
        )}

        {!currentNDVIAnalysis && ndviHistory.length === 0 ? (
          <EmptyDashboardState language={state.language} />
        ) : selectedAnalysisMode === "current" ? (
          <CurrentOverviewSection
            language={state.language}
            t={t}
            currentNDVIAnalysis={currentNDVIAnalysis}
            multiIndices={multiIndices}
            zones={zones}
            alerts={alerts}
            field={state.currentField}
            locale={locale}
          />
        ) : selectedAnalysisMode === "trend" ? (
          <TrendIntelligenceSection
            language={state.language}
            ndviHistory={ndviHistory}
            comparison={comparison}
            multiIndices={multiIndices}
            locale={locale}
          />
        ) : (
          <OperationsSection
            language={state.language}
            weatherData={weatherData}
            weatherStats={weatherStats}
            cropCalendar={cropCalendar}
            fieldBenchmarks={fieldBenchmarks}
            onExportReport={exportReport}
          />
        )}
      </div>
    </div>
  );
}
