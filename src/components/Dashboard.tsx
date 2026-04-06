import React, { startTransition, useEffect, useMemo, useState } from "react";
import { useApp } from "../context/useApp";
import { apiService } from "../services/api";
import {
  AIFieldAnalysisResponse,
  CalculationWindowMetadata,
  FieldPolygon,
  MultiIndexResponse,
  NDVIStatsResponse,
  WeatherMetadata,
  ZoneStat,
} from "../types/api";
import {
  WeatherDay,
  WeatherCodes,
  convertOpenMeteoWeatherData,
} from "../types/weather";
import {
  addDays,
  clampDateToToday,
  formatDate,
  getDaysDifference,
  getTodayDateString,
  parseDate,
} from "../utils/date";
import {
  AlertItem,
  AnalysisWindowMeta,
  AnalysisWindowSection,
  BenchmarkSummary,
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
type CropFamily = "grain" | "rowCrop" | "rice" | "generic";
type SeasonStageId =
  | "preseason"
  | "establishment"
  | "vegetative"
  | "reproductive"
  | "harvest"
  | "offseason";

function toPanelWindow(
  window?: { start_date: string; end_date: string } | null
): { start: string; end: string } | null {
  if (!window?.start_date || !window?.end_date) {
    return null;
  }
  return {
    start: window.start_date,
    end: window.end_date,
  };
}

function windowsDiffer(
  left: { start: string; end: string } | null,
  right: { start: string; end: string } | null
) {
  if (!left || !right) {
    return false;
  }
  return left.start !== right.start || left.end !== right.end;
}

function resolveObservedWindow(
  metadata?: CalculationWindowMetadata | null,
  fallback?: { start: string; end: string } | null
) {
  return toPanelWindow(metadata?.effective_window) ?? fallback ?? null;
}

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

function getFieldCropKey(
  field: Pick<FieldPolygon, "cropMetadata" | "crop_type"> | null
) {
  const metadata = field?.cropMetadata;
  if (metadata?.customCropName?.trim()) {
    return metadata.customCropName.trim().toLowerCase();
  }

  return metadata?.cropType || field?.crop_type || null;
}

function getFieldSeasonKey(
  field: Pick<FieldPolygon, "cropMetadata" | "season_year"> | null
) {
  const metadata = field?.cropMetadata;
  if (metadata?.seasonLabel?.trim()) {
    return metadata.seasonLabel.trim().toLowerCase();
  }

  if (metadata?.seasonYear) {
    return String(metadata.seasonYear);
  }

  if (field?.season_year) {
    return String(field.season_year);
  }

  return null;
}

function getFieldArea(field: Pick<FieldPolygon, "area_ha"> | null) {
  if (!field?.area_ha || field.area_ha <= 0) {
    return null;
  }
  return field.area_ha;
}

function isComparableArea(
  currentField: Pick<FieldPolygon, "area_ha">,
  candidate: Pick<FieldPolygon, "area_ha">
) {
  const currentArea = getFieldArea(currentField);
  const candidateArea = getFieldArea(candidate);

  if (!currentArea || !candidateArea) {
    return true;
  }

  const ratio = Math.max(currentArea, candidateArea) / Math.min(currentArea, candidateArea);
  return ratio <= 1.75;
}

function hasComparableSeasonWindow(
  currentField: Pick<FieldPolygon, "planting_date" | "expected_harvest_date">,
  candidate: Pick<FieldPolygon, "planting_date" | "expected_harvest_date">
) {
  if (
    !currentField.planting_date ||
    !currentField.expected_harvest_date ||
    !candidate.planting_date ||
    !candidate.expected_harvest_date
  ) {
    return true;
  }

  const currentStart = parseDate(currentField.planting_date);
  const currentEnd = parseDate(currentField.expected_harvest_date);
  const candidateStart = parseDate(candidate.planting_date);
  const candidateEnd = parseDate(candidate.expected_harvest_date);

  const startsClose = getDaysDifference(currentStart, candidateStart) <= 60;
  const endsClose = getDaysDifference(currentEnd, candidateEnd) <= 60;
  const overlaps =
    currentStart.getTime() <= candidateEnd.getTime() &&
    candidateStart.getTime() <= currentEnd.getTime();

  return overlaps || (startsClose && endsClose);
}

function getCropFamily(field: Pick<FieldPolygon, "cropMetadata" | "crop_type"> | null): CropFamily {
  const cropKey = getFieldCropKey(field);

  if (cropKey === "wheat" || cropKey === "barley" || cropKey === "canola") {
    return "grain";
  }

  if (
    cropKey === "corn" ||
    cropKey === "sunflower" ||
    cropKey === "cotton" ||
    cropKey === "soybean"
  ) {
    return "rowCrop";
  }

  if (cropKey === "rice") {
    return "rice";
  }

  return "generic";
}

function isComparableBenchmarkField(
  currentField: Pick<
    FieldPolygon,
    "id" | "cropMetadata" | "crop_type" | "season_year" | "area_ha" | "planting_date" | "expected_harvest_date"
  >,
  candidate: Pick<
    FieldPolygon,
    "id" | "cropMetadata" | "crop_type" | "season_year" | "area_ha" | "planting_date" | "expected_harvest_date"
  >
) {
  if (currentField.id === candidate.id) {
    return true;
  }

  const currentCropKey = getFieldCropKey(currentField);
  const candidateCropKey = getFieldCropKey(candidate);
  const currentSeasonKey = getFieldSeasonKey(currentField);
  const candidateSeasonKey = getFieldSeasonKey(candidate);

  const cropMatches =
    !currentCropKey || !candidateCropKey ? true : currentCropKey === candidateCropKey;
  const seasonMatches =
    !currentSeasonKey || !candidateSeasonKey ? true : currentSeasonKey === candidateSeasonKey;
  const areaMatches = isComparableArea(currentField, candidate);
  const seasonWindowMatches = hasComparableSeasonWindow(currentField, candidate);

  return cropMatches && seasonMatches && areaMatches && seasonWindowMatches;
}

function getCropStressProfile(field: Pick<FieldPolygon, "cropMetadata" | "crop_type"> | null) {
  const cropKey = getFieldCropKey(field);

  if (cropKey === "wheat" || cropKey === "barley" || cropKey === "canola") {
    return {
      heatRiskThreshold: 26,
      drySpellThreshold: 8,
      coldRiskThreshold: 1,
      label: "cool-season grain",
    };
  }

  if (
    cropKey === "corn" ||
    cropKey === "sunflower" ||
    cropKey === "cotton" ||
    cropKey === "soybean"
  ) {
    return {
      heatRiskThreshold: 31,
      drySpellThreshold: 10,
      coldRiskThreshold: 4,
      label: "warm-season row crop",
    };
  }

  if (cropKey === "rice") {
    return {
      heatRiskThreshold: 34,
      drySpellThreshold: 14,
      coldRiskThreshold: 8,
      label: "rice system",
    };
  }

  return {
    heatRiskThreshold: 28,
    drySpellThreshold: 6,
    coldRiskThreshold: 2,
    label: "general crop",
  };
}

function getSeasonStageContext(
  field: Pick<FieldPolygon, "cropMetadata" | "crop_type" | "planting_date" | "expected_harvest_date"> | null,
  selectedDateRaw: string
): { family: CropFamily; stage: SeasonStageId } {
  const family = getCropFamily(field);
  if (!field?.planting_date || !field.expected_harvest_date) {
    return { family, stage: "offseason" };
  }

  const selectedDate = parseDate(selectedDateRaw);
  const plantingDate = parseDate(field.planting_date);
  const harvestDate = parseDate(field.expected_harvest_date);

  if (selectedDate.getTime() < plantingDate.getTime()) {
    return { family, stage: "preseason" };
  }

  if (selectedDate.getTime() > harvestDate.getTime()) {
    return { family, stage: "offseason" };
  }

  const totalDays = Math.max(1, getDaysDifference(plantingDate, harvestDate));
  const elapsedDays = getDaysDifference(plantingDate, selectedDate);
  const progress = elapsedDays / totalDays;

  if (progress <= 0.2) {
    return { family, stage: "establishment" };
  }
  if (progress <= 0.55) {
    return { family, stage: "vegetative" };
  }
  if (progress <= 0.85) {
    return { family, stage: "reproductive" };
  }

  return { family, stage: "harvest" };
}

const stageRecommendationCopy: Record<
  "ru" | "kk" | "en",
  Record<CropFamily, Record<SeasonStageId, string[]>>
> = {
  ru: {
    grain: {
      preseason: [
        "Сверьте влагозапас и стартовый азот перед выходом в поле.",
        "Проверьте готовность техники и качество предпосевной подготовки.",
      ],
      establishment: [
        "Проверьте равномерность всходов и раннюю засорённость.",
        "Осмотрите слабые участки на переуплотнение и дефицит влаги.",
      ],
      vegetative: [
        "Сравните густоту и цвет листа на участках с разным NDVI.",
        "Оцените, нужен ли корректирующий азот в отстающих зонах.",
      ],
      reproductive: [
        "Приоритизируйте осмотр флагового листа, влаги и риска теплового стресса.",
        "Сверьте неоднородные зоны с риском потери налива.",
      ],
      harvest: [
        "Используйте неоднородность индекса для очередности уборки.",
        "Проверьте участки с поздним созреванием перед заходом техники.",
      ],
      offseason: ["Обновите сезонный контекст поля, чтобы сравнения были точнее."],
    },
    rowCrop: {
      preseason: [
        "Проверьте прогрев почвы и стартовую влагу перед посевом.",
        "Сверьте план питания и гербицидного окна по полю.",
      ],
      establishment: [
        "Проверьте пропуски в рядах и равномерность раннего старта.",
        "Отдельно осмотрите зоны с низким NDVI на корку и переувлажнение.",
      ],
      vegetative: [
        "Сверьте потребность в поливе или подкормке по неоднородным зонам.",
        "Контролируйте сорняки и ранние признаки угнетения в слабых блоках.",
      ],
      reproductive: [
        "Проверьте цветение или завязь в зонах со сниженным индексом.",
        "Сопоставьте стрессовые зоны с жарой и дефицитом влаги.",
      ],
      harvest: [
        "Используйте картину поля для планирования очередности десикации или уборки.",
        "Отметьте участки с неравномерным подсыханием и поздним завершением сезона.",
      ],
      offseason: ["Добавьте даты сезона, чтобы рекомендации стали stage-aware."],
    },
    rice: {
      preseason: [
        "Согласуйте водный режим чеков и стартовую обеспеченность питанием.",
        "Проверьте подготовку карт полива и выравнивание поверхности.",
      ],
      establishment: [
        "Проверьте равномерность кущения и глубину воды по слабым зонам.",
        "Сопоставьте слабые блоки с качеством воды и засорённостью.",
      ],
      vegetative: [
        "Оцените устойчивость водного режима и ранний азотный дефицит.",
        "Проверьте зоны со сниженным индексом на неоднородность затопления.",
      ],
      reproductive: [
        "Приоритизируйте осмотр метёлки и влагообеспечения в стрессовых участках.",
        "Сверьте критические зоны с перегревом и нестабильным слоем воды.",
      ],
      harvest: [
        "Используйте карту неоднородности для очередности уборки чеков.",
        "Отметьте участки с задержкой созревания перед уборочным окном.",
      ],
      offseason: ["Обновите параметры сезона и водного режима для следующего цикла."],
    },
    generic: {
      preseason: ["Зафиксируйте культуру и даты сезона, чтобы аналитика стала контекстнее."],
      establishment: ["Проверьте равномерность старта и ранние локальные провалы."],
      vegetative: ["Приоритизируйте осмотр зон, где рост отстаёт от остального поля."],
      reproductive: ["Сверьте стрессовые зоны с влагой, питанием и температурным давлением."],
      harvest: ["Используйте неоднородность поля для очередности уборки."],
      offseason: ["Обновите метаданные сезона, чтобы сравнение полей было честнее."],
    },
  },
  kk: {
    grain: {
      preseason: [
        "Егіс алдындағы ылғал қорын және бастапқы азотты нақтылаңыз.",
        "Техника дайындығы мен егіс алдындағы өңдеуді тексеріңіз.",
      ],
      establishment: [
        "Көктеудің біркелкілігін және ерте арамшөп қысымын тексеріңіз.",
        "Әлсіз аймақтарды ылғал мен тығыздалу бойынша қарап шығыңыз.",
      ],
      vegetative: [
        "NDVI әртүрлі аймақтарда жапырақ түсі мен қалыңдығын салыстырыңыз.",
        "Артта қалған бөліктерге түзету азоты керек пе, бағалаңыз.",
      ],
      reproductive: [
        "Флаг жапырағын, ылғалды және ыстық стресс қаупін тексеріңіз.",
        "Әлсіз аймақтарды дән толтыру тәуекелімен салыстырыңыз.",
      ],
      harvest: [
        "Индекс әркелкілігін жинау кезегін жоспарлауға пайдаланыңыз.",
        "Кеш пісетін блоктарды техника кірер алдында белгілеңіз.",
      ],
      offseason: ["Салыстыру дұрысырақ болуы үшін маусым контекстін жаңартыңыз."],
    },
    rowCrop: {
      preseason: [
        "Себу алдында топырақ қызуын және бастапқы ылғалды тексеріңіз.",
        "Қоректендіру мен гербицид терезесін нақтылаңыз.",
      ],
      establishment: [
        "Қатардағы бос орындар мен ерте дамудың біркелкілігін тексеріңіз.",
        "Төмен NDVI аймақтарын қабыршақ пен артық ылғалға тексеріңіз.",
      ],
      vegetative: [
        "Біркелкі емес аймақтар үшін суару не қоректендіру қажеттілігін салыстырыңыз.",
        "Әлсіз блоктарда арамшөп пен ерте стресс белгілерін бақылаңыз.",
      ],
      reproductive: [
        "Төмен индексті аймақтарда гүлдеу не түйін түзу сапасын тексеріңіз.",
        "Стресс аймақтарын ыстық пен ылғал тапшылығымен салыстырыңыз.",
      ],
      harvest: [
        "Алқап көрінісін десикация не жинау кезегін жоспарлауға пайдаланыңыз.",
        "Кеш кебетін және кеш аяқталатын аймақтарды белгілеңіз.",
      ],
      offseason: ["Ұсыныстар phase-aware болуы үшін маусым күндерін қосыңыз."],
    },
    rice: {
      preseason: [
        "Су режимін және бастапқы қоректендіруді келісіңіз.",
        "Суару карталары мен тегістеуді тексеріңіз.",
      ],
      establishment: [
        "Түптенудің біркелкілігін және су деңгейін әлсіз аймақтарда тексеріңіз.",
        "Әлсіз блоктарды су сапасы мен арамшөппен салыстырыңыз.",
      ],
      vegetative: [
        "Су режимінің тұрақтылығын және ерте азот тапшылығын бағалаңыз.",
        "Төмен индексті аймақтарды су басу әркелкілігіне тексеріңіз.",
      ],
      reproductive: [
        "Стрессті бөліктерде масақ пен ылғал режимін тексеріңіз.",
        "Сыни аймақтарды қызып кету және су қабатының тұрақсыздығымен салыстырыңыз.",
      ],
      harvest: [
        "Әркелкілік картасын чектерді жинау кезегіне пайдаланыңыз.",
        "Пісуі кеш аймақтарды жинау алдында белгілеңіз.",
      ],
      offseason: ["Келесі цикл үшін маусым және су режимі параметрлерін жаңартыңыз."],
    },
    generic: {
      preseason: ["Талдауды нақтылау үшін дақыл мен маусым күндерін енгізіңіз."],
      establishment: ["Ерте дамудың біркелкілігін және жергілікті әлсіз нүктелерді тексеріңіз."],
      vegetative: ["Өсуі әлсіз аймақтарды бірінші кезекте тексеріңіз."],
      reproductive: ["Стресс аймақтарын ылғал, қорек және температурамен салыстырыңыз."],
      harvest: ["Алқап әркелкілігін жинау кезегін жоспарлауға пайдаланыңыз."],
      offseason: ["Далаларды салыстыру дұрысырақ болуы үшін маусым метадерегін жаңартыңыз."],
    },
  },
  en: {
    grain: {
      preseason: [
        "Validate stored moisture and starter nitrogen before field entry.",
        "Check machinery readiness and pre-seeding finish quality.",
      ],
      establishment: [
        "Inspect emergence uniformity and early weed pressure.",
        "Review weak blocks for compaction and moisture shortage.",
      ],
      vegetative: [
        "Compare stand density and leaf color across differing NDVI zones.",
        "Assess whether lagging blocks need corrective nitrogen.",
      ],
      reproductive: [
        "Prioritize flag leaf, moisture, and heat-stress scouting in weak zones.",
        "Cross-check uneven blocks against grain-fill risk.",
      ],
      harvest: [
        "Use index variability to sequence harvest passes.",
        "Inspect late-maturity patches before moving equipment in.",
      ],
      offseason: ["Refresh the field season context so comparisons stay honest."],
    },
    rowCrop: {
      preseason: [
        "Check soil warmth and starter moisture before planting.",
        "Review nutrient and herbicide timing for this field.",
      ],
      establishment: [
        "Inspect row gaps and stand uniformity in weak zones.",
        "Check low-NDVI blocks for crusting or excess moisture.",
      ],
      vegetative: [
        "Compare irrigation or sidedress needs across uneven zones.",
        "Scout weak blocks for weeds and early stress signals.",
      ],
      reproductive: [
        "Inspect flowering or pod/ear set in the lower-index zones.",
        "Link stressed blocks with heat and water deficit exposure.",
      ],
      harvest: [
        "Use the field pattern to plan desiccation or harvest order.",
        "Flag uneven dry-down areas before harvest timing decisions.",
      ],
      offseason: ["Add season dates so the recommendations become stage-aware."],
    },
    rice: {
      preseason: [
        "Align water management and starter nutrition before the season ramps up.",
        "Check leveling and irrigation planning for the paddies.",
      ],
      establishment: [
        "Inspect tillering uniformity and water depth in weaker blocks.",
        "Compare weak areas against water quality and weed pressure.",
      ],
      vegetative: [
        "Review water stability and early nitrogen supply.",
        "Inspect low-index zones for uneven flooding patterns.",
      ],
      reproductive: [
        "Prioritize panicle and water-regime scouting in stressed areas.",
        "Link critical blocks with heat and unstable water coverage.",
      ],
      harvest: [
        "Use the variability map to plan harvest order by paddy.",
        "Flag delayed-maturity sections ahead of the harvest window.",
      ],
      offseason: ["Refresh season and water-regime metadata for the next cycle."],
    },
    generic: {
      preseason: ["Add crop and season dates so the analytics can use field context."],
      establishment: ["Check early stand uniformity and localized weak starts."],
      vegetative: ["Prioritize scouting where growth is lagging behind the rest of the field."],
      reproductive: ["Cross-check stress zones against water, nutrition, and heat pressure."],
      harvest: ["Use field unevenness to prioritize harvest order."],
      offseason: ["Refresh season metadata so benchmark cohorts stay honest."],
    },
  },
};

const aiCopy = {
  ru: {
    title: "AI агроном",
    subtitle:
      "AI связывает спутниковые, погодные и зональные сигналы в понятный диагноз и план действий.",
    run: "Сгенерировать AI-анализ",
    auth: "AI-анализ доступен после входа в аккаунт.",
    waitForData: "Сначала запустите NDVI-анализ, чтобы передать модели реальные полевые данные.",
    loading: "Готовим объяснение...",
    summary: "Краткий вывод",
    confidence: "Уверенность",
    confidenceHigh: "Высокая",
    confidenceMedium: "Средняя",
    confidenceLow: "Низкая",
    whatHappened: "Что видит модель",
    causes: "Что могло повлиять",
    actions: "Что делать сейчас",
    inspection: "Что проверить в поле",
    watchNext: "Что отслеживать дальше",
  },
  kk: {
    title: "AI агроном",
    subtitle:
      "AI спутниктік, ауа райы және аймақтық сигналдарды түсінікті диагноз бен әрекет жоспарына айналдырады.",
    run: "AI талдауын жасау",
    auth: "AI талдауы аккаунтқа кіргеннен кейін қолжетімді.",
    waitForData: "Алдымен NDVI талдауын іске қосып, модельге нақты алқап деректерін беріңіз.",
    loading: "Түсіндірме дайындалуда...",
    summary: "Қысқа қорытынды",
    confidence: "Сенімділік",
    confidenceHigh: "Жоғары",
    confidenceMedium: "Орташа",
    confidenceLow: "Төмен",
    whatHappened: "Модель нені көріп тұр",
    causes: "Не әсер етуі мүмкін",
    actions: "Қазір не істеу керек",
    inspection: "Алқапта тексеру",
    watchNext: "Келесіде нені бақылау керек",
  },
  en: {
    title: "AI agronomist",
    subtitle:
      "AI turns satellite, weather, and zoning signals into a field diagnosis and action plan.",
    run: "Generate AI analysis",
    auth: "AI analysis becomes available once you sign into an account.",
    waitForData: "Run the NDVI analysis first so the model receives real field data.",
    loading: "Preparing agronomic explanation...",
    summary: "Short readout",
    confidence: "Confidence",
    confidenceHigh: "High",
    confidenceMedium: "Medium",
    confidenceLow: "Low",
    whatHappened: "What the model sees",
    causes: "Likely drivers",
    actions: "What to do now",
    inspection: "Inspection points",
    watchNext: "Watch next",
  },
} as const;

function getAIConfidenceStyles(confidence: AIFieldAnalysisResponse["analysis"]["confidence"]) {
  if (confidence === "high") {
    return "border-emerald-300/30 bg-emerald-500/10 text-[var(--text-primary)]";
  }
  if (confidence === "medium") {
    return "border-amber-300/30 bg-amber-500/10 text-[var(--text-primary)]";
  }
  return "border-rose-300/30 bg-rose-500/10 text-[var(--text-primary)]";
}

function renderInsightItems(items: string[]) {
  if (items.length === 0) {
    return <div className="text-sm text-[var(--text-muted)]">—</div>;
  }

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={item} className="flex items-start gap-2 text-sm text-[var(--text-secondary)]">
          <span className="mt-1 h-2 w-2 rounded-full bg-emerald-300" />
          <span>{item}</span>
        </div>
      ))}
    </div>
  );
}

function getAIConfidenceLabel(
  copy: (typeof aiCopy)["ru"],
  confidence: AIFieldAnalysisResponse["analysis"]["confidence"]
) {
  if (confidence === "high") {
    return copy.confidenceHigh;
  }
  if (confidence === "medium") {
    return copy.confidenceMedium;
  }
  return copy.confidenceLow;
}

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
  const ai = analysis?.analysis;
  const headline = ai?.headline || ai?.executive_summary || copy.title;
  const confidence = ai?.confidence ?? "low";
  const confidenceReason = ai?.confidence_reason || ai?.narrative || ai?.executive_summary || "—";
  const whatHappened = ai?.what_happened ?? [];
  const likelyCauses = ai?.likely_causes ?? ai?.risks ?? [];
  const nextActions = ai?.next_actions ?? ai?.priorities ?? [];
  const inspectionPoints = ai?.inspection_points ?? [];
  const watchNext = ai?.watch_next ?? ai?.opportunities ?? [];

  return (
    <section className="dd-dashboard-card rounded-[28px] p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--accent-strong)]">
            {copy.title}
          </p>
          <h3 className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
            {copy.title}
          </h3>
          <p className="mt-2 max-w-3xl text-sm text-[var(--text-secondary)]">
            {copy.subtitle}
          </p>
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
        <div className="mt-4 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-soft)] px-4 py-3 text-sm text-[var(--text-secondary)]">
          {isSignedIn ? copy.waitForData : copy.auth}
        </div>
      )}

      {analysis && (
        <div className="mt-5 space-y-4">
          <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
            <div className="rounded-[24px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <div className="text-xs uppercase tracking-[0.18em] text-[var(--accent-strong)]">
                    {copy.summary}
                  </div>
                  <h4 className="mt-2 text-xl font-semibold text-[var(--text-primary)]">
                    {headline}
                  </h4>
                </div>
                <div
                  className={`rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] ${getAIConfidenceStyles(
                    confidence
                  )}`}
                >
                  {copy.confidence}: {getAIConfidenceLabel(copy, confidence)}
                </div>
              </div>
              <p className="mt-4 text-sm leading-7 text-[var(--text-primary)]">
                {ai?.executive_summary ?? "—"}
              </p>
              <p className="mt-4 text-sm leading-7 text-[var(--text-secondary)]">
                {ai?.narrative ?? "—"}
              </p>
            </div>

            <div
              className={`rounded-[24px] border p-5 ${getAIConfidenceStyles(
                confidence
              )}`}
            >
              <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                {copy.confidence}
              </div>
              <div className="mt-2 text-lg font-semibold text-[var(--text-primary)]">
                {getAIConfidenceLabel(copy, confidence)}
              </div>
              <p className="mt-3 text-sm leading-7 text-[var(--text-secondary)]">
                {confidenceReason}
              </p>
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            {[
              {
                title: copy.whatHappened,
                items: whatHappened,
              },
              {
                title: copy.causes,
                items: likelyCauses,
              },
              {
                title: copy.actions,
                items: nextActions,
              },
              {
                title: copy.inspection,
                items: inspectionPoints,
              },
              {
                title: copy.watchNext,
                items: watchNext,
              },
            ].map((section) => (
              <div
                key={section.title}
                  className="rounded-[24px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4"
              >
                <h4 className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--text-primary)]">
                  {section.title}
                </h4>
                <div className="mt-3">{renderInsightItems(section.items)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function buildCropCalendar(
  field: FieldPolygon | null,
  endDate: string,
  language: "ru" | "kk" | "en"
): CropCalendarItem[] {
  const selectedDate = parseDate(endDate);
  const month = selectedDate.getMonth();
  const cropType = getFieldCropKey(field);

  const copy = {
    ru: {
      generic: [
        {
          id: "prep",
          title: "Подготовка и старт сезона",
          months: "Март - апрель",
          note: "Проверьте влагу, подготовку почвы и стартовое питание.",
          monthIndex: [2, 3],
        },
        {
          id: "establish",
          title: "Формирование посевов",
          months: "Май - июнь",
          note: "Следите за равномерностью всходов, засорённостью и ранним стрессом.",
          monthIndex: [4, 5],
        },
        {
          id: "canopy",
          title: "Активная вегетация",
          months: "Июль - август",
          note: "Смотрите на зоны стресса, влагу и отклонения по индексам.",
          monthIndex: [6, 7],
        },
        {
          id: "finish",
          title: "Созревание и уборка",
          months: "Сентябрь - октябрь",
          note: "Оценивайте неоднородность созревания и планируйте проход техники.",
          monthIndex: [8, 9],
        },
      ],
      grain: [
        {
          id: "prep",
          title: "Предпосевная подготовка",
          months: "Март - апрель",
          note: "Уточните влагозапас, стартовый азот и качество подготовки посевного ложа.",
          monthIndex: [2, 3],
        },
        {
          id: "tillering",
          title: "Всходы и кущение",
          months: "Апрель - май",
          note: "Следите за густотой, сорняками и локальными провалами по всходам.",
          monthIndex: [3, 4],
        },
        {
          id: "stem",
          title: "Выход в трубку и налив",
          months: "Июнь - июль",
          note: "Сравнивайте участки по темпу роста, влаге и признакам азотного стресса.",
          monthIndex: [5, 6],
        },
        {
          id: "harvest",
          title: "Созревание и уборка",
          months: "Июль - август",
          note: "Ищите разнородность по зрелости и заранее планируйте уборочную логистику.",
          monthIndex: [6, 7],
        },
      ],
      rowCrop: [
        {
          id: "prep",
          title: "Подготовка и посев",
          months: "Апрель - май",
          note: "Проверьте температуру почвы, стартовую влагу и качество сева.",
          monthIndex: [3, 4],
        },
        {
          id: "vegetative",
          title: "Ранний вегетативный рост",
          months: "Май - июнь",
          note: "Контролируйте равномерность ряда, сорняки и ранний дефицит влаги.",
          monthIndex: [4, 5],
        },
        {
          id: "reproductive",
          title: "Формирование биомассы",
          months: "Июль - август",
          note: "Смотрите на стрессовые зоны, перегрев и разницу по плотности полога.",
          monthIndex: [6, 7],
        },
        {
          id: "finish",
          title: "Налив и уборка",
          months: "Сентябрь - октябрь",
          note: "Оценивайте неравномерность созревания и влажность перед уборкой.",
          monthIndex: [8, 9],
        },
      ],
      rice: [
        {
          id: "prep",
          title: "Подготовка чеков",
          months: "Апрель - май",
          note: "Согласуйте водный режим, подготовку поля и стартовую обеспеченность питанием.",
          monthIndex: [3, 4],
        },
        {
          id: "establish",
          title: "Кущение и набор листовой массы",
          months: "Май - июнь",
          note: "Контролируйте равномерность, качество воды и сорную растительность.",
          monthIndex: [4, 5],
        },
        {
          id: "panicle",
          title: "Выход в метёлку и налив",
          months: "Июль - август",
          note: "Следите за перепадами по влаге, азоту и локальными стрессовыми пятнами.",
          monthIndex: [6, 7],
        },
        {
          id: "harvest",
          title: "Созревание и уборка",
          months: "Сентябрь - октябрь",
          note: "Сверяйте равномерность зрелости и готовность к уборке по участкам.",
          monthIndex: [8, 9],
        },
      ],
    },
    kk: {
      generic: [
        {
          id: "prep",
          title: "Маусымға дайындық",
          months: "Наурыз - сәуір",
          note: "Ылғал, топырақ дайындығы және бастапқы қоректенуді тексеріңіз.",
          monthIndex: [2, 3],
        },
        {
          id: "establish",
          title: "Көктеу мен қалыптасу",
          months: "Мамыр - маусым",
          note: "Көктеу біркелкілігіне, арамшөпке және ерте стресске қараңыз.",
          monthIndex: [4, 5],
        },
        {
          id: "canopy",
          title: "Белсенді вегетация",
          months: "Шілде - тамыз",
          note: "Стресс аймақтарын, ылғалды және индекстегі ауытқуларды бақылаңыз.",
          monthIndex: [6, 7],
        },
        {
          id: "finish",
          title: "Пісу және жинау",
          months: "Қыркүйек - қазан",
          note: "Пісудің әркелкілігін бағалап, техника қозғалысын жоспарлаңыз.",
          monthIndex: [8, 9],
        },
      ],
      grain: [
        {
          id: "prep",
          title: "Егіске дайындық",
          months: "Наурыз - сәуір",
          note: "Ылғал қорын, бастапқы азотты және егіс орнының сапасын нақтылаңыз.",
          monthIndex: [2, 3],
        },
        {
          id: "tillering",
          title: "Көктеу және түптену",
          months: "Сәуір - мамыр",
          note: "Қалыңдықты, арамшөпті және сирек шыққан аймақтарды бақылаңыз.",
          monthIndex: [3, 4],
        },
        {
          id: "stem",
          title: "Сабақтану және дән толтыру",
          months: "Маусым - шілде",
          note: "Өсу қарқынын, ылғалды және азот жетіспеушілігі белгілерін салыстырыңыз.",
          monthIndex: [5, 6],
        },
        {
          id: "harvest",
          title: "Пісу және жинау",
          months: "Шілде - тамыз",
          note: "Пісудің біркелкілігін қарап, жинау логистикасын алдын ала жоспарлаңыз.",
          monthIndex: [6, 7],
        },
      ],
      rowCrop: [
        {
          id: "prep",
          title: "Дайындық және себу",
          months: "Сәуір - мамыр",
          note: "Топырақ температурасы, бастапқы ылғал және себу сапасын тексеріңіз.",
          monthIndex: [3, 4],
        },
        {
          id: "vegetative",
          title: "Ерте вегетативті өсу",
          months: "Мамыр - маусым",
          note: "Қатар біркелкілігін, арамшөпті және ерте ылғал тапшылығын бақылаңыз.",
          monthIndex: [4, 5],
        },
        {
          id: "reproductive",
          title: "Биомасса қалыптастыру",
          months: "Шілде - тамыз",
          note: "Стресс аймақтарын, ыстықты және жапырақ жабыны тығыздығын бақылаңыз.",
          monthIndex: [6, 7],
        },
        {
          id: "finish",
          title: "Толысу және жинау",
          months: "Қыркүйек - қазан",
          note: "Пісудің әркелкілігі мен жинау алдындағы ылғалдылықты бағалаңыз.",
          monthIndex: [8, 9],
        },
      ],
      rice: [
        {
          id: "prep",
          title: "Алқапты және су режимін дайындау",
          months: "Сәуір - мамыр",
          note: "Су режимін, алқап дайындығын және бастапқы қоректі келісіңіз.",
          monthIndex: [3, 4],
        },
        {
          id: "establish",
          title: "Түптену және жапырақ массасы",
          months: "Мамыр - маусым",
          note: "Біркелкілікке, су сапасына және арамшөпке назар аударыңыз.",
          monthIndex: [4, 5],
        },
        {
          id: "panicle",
          title: "Масақтану және дән толтыру",
          months: "Шілде - тамыз",
          note: "Ылғал, азот және жергілікті стресс дақтарын бақылаңыз.",
          monthIndex: [6, 7],
        },
        {
          id: "harvest",
          title: "Пісу және жинау",
          months: "Қыркүйек - қазан",
          note: "Аймақтар бойынша пісу біркелкілігін және жинау дайындығын салыстырыңыз.",
          monthIndex: [8, 9],
        },
      ],
    },
    en: {
      generic: [
        {
          id: "prep",
          title: "Season setup",
          months: "Mar - Apr",
          note: "Check moisture, soil readiness, and starter nutrition before the crop accelerates.",
          monthIndex: [2, 3],
        },
        {
          id: "establish",
          title: "Establishment",
          months: "May - Jun",
          note: "Watch stand uniformity, weeds, and early stress pockets.",
          monthIndex: [4, 5],
        },
        {
          id: "canopy",
          title: "Active canopy growth",
          months: "Jul - Aug",
          note: "Track stress zones, moisture balance, and index divergence.",
          monthIndex: [6, 7],
        },
        {
          id: "finish",
          title: "Maturity and harvest",
          months: "Sep - Oct",
          note: "Assess uneven maturity and prepare harvest logistics.",
          monthIndex: [8, 9],
        },
      ],
      grain: [
        {
          id: "prep",
          title: "Pre-seeding setup",
          months: "Mar - Apr",
          note: "Validate stored moisture, starter nitrogen, and seedbed quality.",
          monthIndex: [2, 3],
        },
        {
          id: "tillering",
          title: "Emergence and tillering",
          months: "Apr - May",
          note: "Monitor stand density, weeds, and localized gaps.",
          monthIndex: [3, 4],
        },
        {
          id: "stem",
          title: "Stem extension and grain fill",
          months: "Jun - Jul",
          note: "Compare growth pace, moisture, and nitrogen stress symptoms.",
          monthIndex: [5, 6],
        },
        {
          id: "harvest",
          title: "Maturity and harvest",
          months: "Jul - Aug",
          note: "Look for uneven maturity and pre-plan harvest sequencing.",
          monthIndex: [6, 7],
        },
      ],
      rowCrop: [
        {
          id: "prep",
          title: "Planting setup",
          months: "Apr - May",
          note: "Check soil temperature, starter moisture, and planting quality.",
          monthIndex: [3, 4],
        },
        {
          id: "vegetative",
          title: "Early vegetative growth",
          months: "May - Jun",
          note: "Track row uniformity, weeds, and early water deficit.",
          monthIndex: [4, 5],
        },
        {
          id: "reproductive",
          title: "Biomass build-up",
          months: "Jul - Aug",
          note: "Watch stress zones, heat load, and canopy density differences.",
          monthIndex: [6, 7],
        },
        {
          id: "finish",
          title: "Fill and harvest",
          months: "Sep - Oct",
          note: "Assess maturity unevenness and harvest moisture conditions.",
          monthIndex: [8, 9],
        },
      ],
      rice: [
        {
          id: "prep",
          title: "Paddy and water setup",
          months: "Apr - May",
          note: "Align water management, field preparation, and starter nutrition.",
          monthIndex: [3, 4],
        },
        {
          id: "establish",
          title: "Tillering and leaf mass",
          months: "May - Jun",
          note: "Monitor uniformity, water quality, and weed pressure.",
          monthIndex: [4, 5],
        },
        {
          id: "panicle",
          title: "Panicle and grain fill",
          months: "Jul - Aug",
          note: "Watch moisture swings, nitrogen stress, and localized weak blocks.",
          monthIndex: [6, 7],
        },
        {
          id: "harvest",
          title: "Maturity and harvest",
          months: "Sep - Oct",
          note: "Compare maturity consistency and harvest readiness by block.",
          monthIndex: [8, 9],
        },
      ],
    },
  } as const;

  const templateName =
    cropType === "wheat" || cropType === "barley" || cropType === "canola"
      ? "grain"
      : cropType === "corn" || cropType === "sunflower" || cropType === "cotton" || cropType === "soybean"
      ? "rowCrop"
      : cropType === "rice"
      ? "rice"
      : "generic";

  const plantingDate = field?.planting_date ? parseDate(field.planting_date) : null;
  const expectedHarvestDate = field?.expected_harvest_date
    ? parseDate(field.expected_harvest_date)
    : null;
  const locale = getLocale(language);
  const template = copy[language][templateName];

  if (
    plantingDate &&
    expectedHarvestDate &&
    expectedHarvestDate.getTime() >= plantingDate.getTime()
  ) {
    const totalDays = Math.max(1, getDaysDifference(plantingDate, expectedHarvestDate));
    const checkpoints = [0, 0.2, 0.45, 0.75, 1];

    return template.map((item, index) => {
      const stageStart = addDays(plantingDate, Math.round(totalDays * checkpoints[index]));
      const stageEnd =
        index === template.length - 1
          ? expectedHarvestDate
          : addDays(plantingDate, Math.max(0, Math.round(totalDays * checkpoints[index + 1]) - 1));
      const status =
        selectedDate < stageStart
          ? "upcoming"
          : selectedDate > stageEnd
          ? "completed"
          : "current";

      return {
        id: item.id,
        title: item.title,
        months: `${stageStart.toLocaleDateString(locale, {
          month: "short",
          day: "numeric",
        })} - ${stageEnd.toLocaleDateString(locale, {
          month: "short",
          day: "numeric",
        })}`,
        note: item.note,
        status,
      } as CropCalendarItem;
    });
  }

  return template.map((item) => {
    const [startMonth, endMonth] = item.monthIndex;
    const status =
      month >= startMonth && month <= endMonth
        ? "current"
        : month > endMonth
        ? "completed"
        : "upcoming";

    return {
      id: item.id,
      title: item.title,
      months: item.months,
      note: item.note,
      status,
    } as CropCalendarItem;
  });
}

export function Dashboard() {
  const { state, dispatch, t } = useApp();
  const todayDateString = getTodayDateString();
  const [startDate, setStartDate] = useState(formatDate(addDays(clampDateToToday(new Date()), -30)));
  const [endDate, setEndDate] = useState(todayDateString);
  const [ndviHistory, setNdviHistory] = useState<NDVIHistoryPoint[]>([]);
  const [currentNDVIAnalysis, setCurrentNDVIAnalysis] = useState<NDVIAnalysis | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherDay[] | null>(null);
  const [weatherMetadata, setWeatherMetadata] = useState<WeatherMetadata | null>(null);
  const [multiIndices, setMultiIndices] = useState<MultiIndexResponse["indices"] | null>(null);
  const [zones, setZones] = useState<ZoneStat[]>([]);
  const [comparison, setComparison] = useState<ComparisonInsight | null>(null);
  const [analysisWindow, setAnalysisWindow] = useState<AnalysisWindowMeta | null>(null);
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
    field: FieldPolygon | null,
    selectedEndDate: string,
    health: NDVIAnalysis["vegetationHealth"],
    trend: NDVIAnalysis["trend"],
    std: number
  ): string[] => {
    const recommendations: string[] = [];
    const { family, stage } = getSeasonStageContext(field, selectedEndDate);
    recommendations.push(...stageRecommendationCopy[state.language][family][stage]);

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
      ? [...new Set(recommendations)]
      : [t.dashboard.recommendations.continueMonitoring];
  };

  const analyzeNDVIStats = (
    stats: NDVIStatsResponse,
    field: FieldPolygon | null,
    selectedEndDate: string
  ): NDVIAnalysis => {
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
        field,
        selectedEndDate,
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
    const candidates = state.savedFields.filter((field) => field.geometry?.[0]?.length);
    const prioritizedFields = [...candidates]
      .sort((left, right) => {
        const leftComparable = isComparableBenchmarkField(currentField, left) ? 1 : 0;
        const rightComparable = isComparableBenchmarkField(currentField, right) ? 1 : 0;

        if (leftComparable !== rightComparable) {
          return rightComparable - leftComparable;
        }

        const leftAreaDelta = Math.abs((left.area_ha ?? 0) - (currentField.area_ha ?? 0));
        const rightAreaDelta = Math.abs((right.area_ha ?? 0) - (currentField.area_ha ?? 0));
        return leftAreaDelta - rightAreaDelta;
      })
      .slice(0, 6);

    const results = await Promise.allSettled(
      prioritizedFields.map(async (field) => {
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
          cropMetadata: field.cropMetadata,
          crop_type: field.crop_type,
          season_year: field.season_year,
          area_ha: field.area_ha,
          planting_date: field.planting_date,
          expected_harvest_date: field.expected_harvest_date,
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
          cropMetadata?: FieldPolygon["cropMetadata"];
          crop_type?: FieldPolygon["crop_type"];
          season_year?: FieldPolygon["season_year"];
          area_ha?: FieldPolygon["area_ha"];
          planting_date?: FieldPolygon["planting_date"];
          expected_harvest_date?: FieldPolygon["expected_harvest_date"];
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
          analysis: analyzeNDVIStats(statsResponse, state.currentField, endDate),
        };
      });

      const observedWindow =
        resolveObservedWindow(
          {
            requested_window: timeseriesResponse.metadata.requested_window,
            effective_window: timeseriesResponse.metadata.effective_window,
          },
          history.length > 0
            ? {
                start: history[0].date,
                end: history[history.length - 1].date,
              }
            : null
        );
      const baselineRequested = {
        start: comparisonWindow.baseline_start_date,
        end: comparisonWindow.baseline_end_date,
      };
      const currentRequested = {
        start: comparisonWindow.comparison_start_date,
        end: comparisonWindow.comparison_end_date,
      };
      const baselineObserved = resolveObservedWindow(
        comparisonResponse.metadata?.baseline ?? undefined
      );
      const currentObserved = resolveObservedWindow(
        comparisonResponse.metadata?.comparison ?? undefined
      );
      const seriesMode = timeseriesResponse.metadata.sampling.daily_series ? "daily" : "sampled";
      const samplesRequested = timeseriesResponse.metadata.sampling.requested_samples;
      const samplesReturned = timeseriesResponse.metadata.sampling.returned_points;
      const backendMayExpandWindows =
        windowsDiffer(
          {
            start: startDate,
            end: endDate,
          },
          observedWindow
        ) ||
        windowsDiffer(baselineRequested, baselineObserved) ||
        windowsDiffer(currentRequested, currentObserved);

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
        setAnalysisWindow({
          requestedWindow: {
            start: startDate,
            end: endDate,
          },
          observedWindow,
          comparisonWindow: {
            baselineRequested,
            baselineObserved,
            currentRequested,
            currentObserved,
          },
          samplesRequested,
          samplesReturned,
          sampledDates: timeseriesResponse.metadata.sampling.sampled_dates,
          seriesMode,
          backendMayExpandWindows,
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
      setAnalysisWindow(null);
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
        date_window: analysisWindow
          ? `Requested window: ${analysisWindow.requestedWindow.start} → ${analysisWindow.requestedWindow.end}. Observed satellite dates: ${
              analysisWindow.observedWindow
                ? `${analysisWindow.observedWindow.start} → ${analysisWindow.observedWindow.end}`
                : "no observations"
            }. Series mode: ${analysisWindow.seriesMode}. Planned points: ${
              analysisWindow.samplesRequested
            }. Returned points: ${analysisWindow.samplesReturned}.`
          : `${startDate} → ${endDate}`,
        field_context: {
          crop_type: state.currentField.crop_type ?? null,
          season_year: state.currentField.season_year ?? null,
          planting_date: state.currentField.planting_date ?? null,
          expected_harvest_date: state.currentField.expected_harvest_date ?? null,
          area_ha: state.currentField.area_ha ?? null,
          timezone: weatherMetadata?.timezone ?? null,
          analysis_window: analysisWindow
            ? {
                requested_window: analysisWindow.requestedWindow,
                observed_window: analysisWindow.observedWindow,
                baseline_requested_window: analysisWindow.comparisonWindow.baselineRequested,
                baseline_observed_window: analysisWindow.comparisonWindow.baselineObserved,
                current_requested_window: analysisWindow.comparisonWindow.currentRequested,
                current_observed_window: analysisWindow.comparisonWindow.currentObserved,
                series_mode: analysisWindow.seriesMode,
                sampled_dates: analysisWindow.sampledDates,
                planned_points: analysisWindow.samplesRequested,
                returned_points: analysisWindow.samplesReturned,
                backend_expanded_window: analysisWindow.backendMayExpandWindows,
              }
            : null,
        },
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
      const response = await apiService.getWeatherRange({
        lat,
        lon,
        start_date: startDate,
        end_date: endDate,
      });

      setWeatherData(convertOpenMeteoWeatherData(response));
      setWeatherMetadata(response.metadata ?? null);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unknown error";
      dispatch({
        type: "SET_ERROR",
        payload: `${t.dashboard.errors.weatherError}: ${message}`,
      });
      setWeatherData(null);
      setWeatherMetadata(null);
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
    const maxPrecipitationDay = weatherData.reduce(
      (max, day) => Math.max(max, day.precipitation),
      0
    );
    const hottestDay = weatherData.reduce(
      (max, day) => Math.max(max, day.tempMax),
      weatherData[0]?.tempMax ?? 0
    );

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
      maxPrecipitationDay: Math.round(maxPrecipitationDay * 10) / 10,
      hottestDay: Math.round(hottestDay * 10) / 10,
      dominantWeather: dominantWeatherCode ? WeatherCodes[dominantWeatherCode] : null,
    };
  }, [weatherData]);

  const alerts = useMemo<AlertItem[]>(() => {
    const nextAlerts: AlertItem[] = [];
    const criticalZone = zones.find((zone) => zone.label === "critical");
    const stressedZone = zones.find((zone) => zone.label === "stressed");
    const cropStressProfile = getCropStressProfile(state.currentField);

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
      if (
        weatherStats.avgTempMax >= cropStressProfile.heatRiskThreshold &&
        weatherStats.totalPrecipitation < cropStressProfile.drySpellThreshold
      ) {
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
              ? "Высокая температура идёт вместе с дефицитом осадков для выбранной культуры."
              : state.language === "kk"
              ? "Жоғары температура таңдалған дақыл үшін жауын аздығымен бірге жүр."
              : `High temperatures are pairing with low rainfall for this ${cropStressProfile.label} profile.`,
          value: `${weatherStats.avgTempMax}°C`,
        });
      }
      if (weatherStats.avgTempMin <= cropStressProfile.coldRiskThreshold) {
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
              ? "Минимальные температуры близки к стрессовому порогу для выбранной культуры."
              : state.language === "kk"
              ? "Минималды температура таңдалған дақыл үшін стресс шегіне жақын."
              : `Minimum temperatures are approaching the stress threshold for this ${cropStressProfile.label} profile.`,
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
  }, [comparison, state.currentField, state.language, weatherStats, zones]);

  const cropCalendar = useMemo<CropCalendarItem[]>(() => {
    return buildCropCalendar(state.currentField, endDate, state.language);
  }, [endDate, state.currentField, state.language]);

  const dominantZone = useMemo(() => {
    if (zones.length === 0) return null;
    return [...zones].sort((left, right) => right.percentage - left.percentage)[0];
  }, [zones]);

  const benchmarkSummary = useMemo<BenchmarkSummary>(() => {
    if (!state.currentField || fieldBenchmarks.length === 0) {
      return {
        mode: "raw",
        excludedCount: 0,
        hasMixedContext: false,
      };
    }

    const currentCropKey = getFieldCropKey(state.currentField);
    const currentSeasonKey = getFieldSeasonKey(state.currentField);
    const hasContext = Boolean(currentCropKey || currentSeasonKey);
    const comparableCount = fieldBenchmarks.filter((field) =>
      isComparableBenchmarkField(state.currentField, field)
    ).length;

    return {
      mode: hasContext && comparableCount >= 2 ? "comparable" : "raw",
      excludedCount:
        hasContext && comparableCount >= 2 ? fieldBenchmarks.length - comparableCount : 0,
      hasMixedContext:
        hasContext &&
        fieldBenchmarks.some((field) => !isComparableBenchmarkField(state.currentField, field)),
    };
  }, [fieldBenchmarks, state.currentField]);

  const displayedBenchmarks = useMemo(() => {
    if (!state.currentField || benchmarkSummary.mode !== "comparable") {
      return fieldBenchmarks;
    }

    return fieldBenchmarks
      .filter((field) => isComparableBenchmarkField(state.currentField, field))
      .map((field, index) => ({
        ...field,
        rank: index + 1,
      }));
  }, [benchmarkSummary.mode, fieldBenchmarks, state.currentField]);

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
          <p>Requested window: ${startDate} - ${endDate}</p>
          <p>Returned observations: ${
            analysisWindow?.observedWindow
              ? `${analysisWindow.observedWindow.start} - ${analysisWindow.observedWindow.end}`
              : "—"
          }</p>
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
          onStartDateChange={(value) =>
            setStartDate(formatDate(clampDateToToday(parseDate(value))))
          }
          onEndDateChange={(value) =>
            setEndDate(formatDate(clampDateToToday(parseDate(value))))
          }
          onPresetSelect={(days) => {
            const end = clampDateToToday(new Date());
            const start = addDays(end, -days);
            setEndDate(formatDate(end));
            setStartDate(formatDate(start));
          }}
          maxDate={todayDateString}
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

        <AnalysisWindowSection
          t={t}
          locale={locale}
          analysisWindow={analysisWindow}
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
          <div className="rounded-[24px] border border-red-300/20 bg-red-500/10 px-5 py-4 text-sm text-[var(--text-primary)]">
            {state.error}
          </div>
        )}

        {rateLimitInfo && (
          <div className="rounded-[24px] border border-[var(--border-color)] bg-[var(--surface-soft)] px-5 py-4 text-sm text-[var(--text-secondary)]">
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
            t={t}
            language={state.language}
            ndviHistory={ndviHistory}
            comparison={comparison}
            multiIndices={multiIndices}
            analysisWindow={analysisWindow}
            locale={locale}
          />
        ) : (
          <OperationsSection
            t={t}
            language={state.language}
            weatherData={weatherData}
            weatherStats={weatherStats}
            cropCalendar={cropCalendar}
            fieldBenchmarks={displayedBenchmarks}
            benchmarkSummary={benchmarkSummary}
            weatherMetadata={weatherMetadata}
            field={state.currentField}
            locale={locale}
            onExportReport={exportReport}
          />
        )}
      </div>
    </div>
  );
}
