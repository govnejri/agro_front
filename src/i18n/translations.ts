export interface Translation {
  // Navigation
  navigation: {
    fieldSetup: string;
    mapView: string;
    dashboard: string;
    currentField: string;
    mapControls: string;
    analysisControls: string;
  };
  
  // Field Setup
  fieldSetup: {
    title: string;
    subtitle: string;
    fieldNamePlaceholder: string;
    cropMetadataTitle: string;
    uploadGeoJSON: string;
    clear: string;
    saveField: string;
    skipForNow: string;
    metadata: {
      cropType: string;
      seasonYear: string;
      plantingDate: string;
      harvestDate: string;
      helper: string;
      cropOptions: {
        wheat: string;
        barley: string;
        corn: string;
        sunflower: string;
        canola: string;
        cotton: string;
        rice: string;
        soybean: string;
        other: string;
      };
    };
    instructions: {
      draw: string;
      upload: string;
      edit: string;
    };
    errors: {
      invalidPolygon: string;
      invalidGeoJSON: string;
      parseError: string;
      uploadError: string;
    };
  };
  
  // Map View
  mapView: {
    layerMode: string;
    ndvi: string;
    weather: string;
    both: string;
    dataRange: string;
    days: string;
    loading: {
      ndvi: string;
      weather: string;
      both: string;
    };
    legends: {
      ndviScale: string;
      poorVegetation: string;
      healthyVegetation: string;
      weatherData: string;
      openMeteoInfo: string;
      date: string;
      dataFrom: string;
    };
    weatherInfo: {
      temperature: string;
      precipitation: string;
      windSpeed: string;
      weatherInformation: string;
    };
    emptyState: {
      title: string;
      description: string;
      primaryAction: string;
      secondaryHint: string;
    };
    errors: {
      noField: string;
      ndviLoadError: string;
      weatherLoadError: string;
    };
  };
  
  // Dashboard
  dashboard: {
    title: string;
    subtitle: string;
    analysisMode: string;
    current: string;
    trendTab: string;
    history: string;
    analysisPeriod: string;
    startDate: string;
    endDate: string;
    daysSelected: string;
    windowing: {
      title: string;
      requestedWindow: string;
      observedWindow: string;
      observationFootprint: string;
      seriesResolution: string;
      sampledSeries: string;
      sampledSeriesHint: string;
      dailySeries: string;
      dailySeriesHint: string;
      returnedPoints: string;
      comparisonTitle: string;
      requestedBaseline: string;
      requestedCurrent: string;
      serviceWindowHint: string;
    };
    quickPresets: {
      sevenDays: string;
      thirtyDays: string;
      ninetyDays: string;
      oneYear: string;
    };
    buttons: {
      analyzeNDVI: string;
      getWeatherData: string;
    };
    currentAnalysis: {
      title: string;
      vegetationHealth: string;
      trendDirection: string;
      ndviRange: string;
      variability: string;
      minToMax: string;
      fieldUniformity: string;
      managementRecommendations: string;
    };
    trendAnalysis: {
      title: string;
      averageNDVI: string;
      maximumNDVI: string;
      minimumNDVI: string;
      dataPoints: string;
      overallTrend: string;
      changeRate: string;
      ndviTimeline: string;
    };
    historicalComparison: {
      title: string;
      date: string;
      meanNDVI: string;
      minMax: string;
      healthStatus: string;
      stdDev: string;
      actions: string;
      copyURL: string;
    };
    weatherAnalysis: {
      title: string;
      dominantWeather: string;
      temperatureRange: string;
      averageDailyRange: string;
      totalPrecipitation: string;
      overSelectedPeriod: string;
      avgWindSpeed: string;
      maximumDailyAverage: string;
      date: string;
      weather: string;
      temperature: string;
      precipitation: string;
      windSpeed: string;
    };
    fieldInfo: {
      title: string;
      fieldName: string;
      centerCoordinates: string;
      created: string;
      area: string;
      polygonPoints: string;
      vertices: string;
      crop: string;
      variety: string;
      season: string;
      notSpecified: string;
    };
    operationsContext: {
      cropPlan: string;
      benchmarkComparable: string;
      benchmarkRaw: string;
      benchmarkFiltered: string;
      benchmarkMixed: string;
    };
    health: {
      excellent: string;
      good: string;
      fair: string;
      poor: string;
      critical: string;
    };
    trend: {
      improving: string;
      stable: string;
      declining: string;
    };
    variability: {
      high: string;
      medium: string;
      low: string;
    };
    recommendations: {
      soilTesting: string;
      irrigationCheck: string;
      pestCheck: string;
      weatherMonitoring: string;
      fertilizationAdjust: string;
      increaseMonitoring: string;
      zoneManagement: string;
      investigateLowAreas: string;
      maintainPractices: string;
      documentStrategies: string;
      targetedNutrients: string;
      waterManagement: string;
      continueMonitoring: string;
    };
    errors: {
      noField: string;
      ndviError: string;
      weatherError: string;
      invalidDateRange: string;
    };
    rateLimitStatus: string;
    requestsRemaining: string;
    rateLimitWarning: string;
  };
  
  // Common
  common: {
    loading: string;
    error: string;
    today: string;
    tomorrow: string;
    yesterday: string;
    monday: string;
    tuesday: string;
    wednesday: string;
    thursday: string;
    friday: string;
    saturday: string;
    sunday: string;
    january: string;
    february: string;
    march: string;
    april: string;
    may: string;
    june: string;
    july: string;
    august: string;
    september: string;
    october: string;
    november: string;
    december: string;
  };
}

export const translations: Record<string, Translation> = {
  ru: {
    navigation: {
      fieldSetup: "Настройка поля",
      mapView: "Карта",
      dashboard: "Панель управления",
      currentField: "Текущее поле",
      mapControls: "Управление картой",
      analysisControls: "Управление анализом",
    },
    fieldSetup: {
      title: "Определите границы вашего поля",
      subtitle: "Нарисуйте или загрузите границы поля для начала мониторинга NDVI и погодных данных.",
      fieldNamePlaceholder: "Введите название поля...",
      cropMetadataTitle: "Культура и сезон",
      uploadGeoJSON: "Загрузить GeoJSON",
      clear: "Очистить",
      saveField: "Сохранить поле",
      skipForNow: "Пропустить",
      metadata: {
        cropType: "Культура",
        seasonYear: "Сезонный год",
        plantingDate: "Дата посева",
        harvestDate: "Плановая уборка",
        helper:
          "Эти поля теперь сохраняются в аккаунте и помогают честнее строить crop-aware календарь, сравнение и AI-анализ.",
        cropOptions: {
          wheat: "Пшеница",
          barley: "Ячмень",
          corn: "Кукуруза",
          sunflower: "Подсолнечник",
          canola: "Рапс",
          cotton: "Хлопок",
          rice: "Рис",
          soybean: "Соя",
          other: "Другое",
        },
      },
      instructions: {
        draw: "Кликните для начала рисования границ поля",
        upload: "Или загрузите файл GeoJSON",
        edit: "Редактируйте точки после рисования",
      },
      errors: {
        invalidPolygon: "Неверный полигон. Убедитесь, что полигон правильно замкнут.",
        invalidGeoJSON: "Неверный формат GeoJSON полигона.",
        parseError: "Не удалось разобрать файл GeoJSON.",
        uploadError: "Пожалуйста, загрузите корректный файл GeoJSON с полигоном.",
      },
    },
    mapView: {
      layerMode: "Режим слоя",
      ndvi: "NDVI",
      weather: "Погода",
      both: "Оба",
      dataRange: "Диапазон данных",
      days: "дней",
      loading: {
        ndvi: "Загрузка данных NDVI",
        weather: "Загрузка данных о погоде",
        both: "Загрузка данных NDVI и погоды",
      },
      legends: {
        ndviScale: "Шкала NDVI",
        poorVegetation: "Плохая растительность",
        healthyVegetation: "Здоровая растительность",
        weatherData: "Данные о погоде",
        openMeteoInfo: "Информация о погоде Open-Meteo",
        date: "Дата",
        dataFrom: "Данные",
      },
      weatherInfo: {
        temperature: "Температура",
        precipitation: "Осадки",
        windSpeed: "Скорость ветра",
        weatherInformation: "Информация о погоде",
      },
      emptyState: {
        title: "Сначала выберите или создайте поле",
        description: "Карта уже доступна, но для NDVI и погодных данных нужен контур поля. Создайте его на следующем шаге, чтобы сразу видеть полезную аналитику.",
        primaryAction: "Перейти к настройке поля",
        secondaryHint: "После сохранения поля карта автоматически сфокусируется на его границах.",
      },
      errors: {
        noField: "Поле не выбрано. Пожалуйста, сначала настройте поле или пропустите для использования карты без границ поля.",
        ndviLoadError: "Не удалось загрузить данные NDVI",
        weatherLoadError: "Не удалось загрузить данные о погоде",
      },
    },
    dashboard: {
      title: "Панель управления сельскохозяйственной аналитикой",
      subtitle: "Комплексный анализ здоровья растительности с статистикой в реальном времени, мониторингом погоды и анализом трендов на основе Open-Meteo и Google Earth Engine.",
      analysisMode: "Режим анализа",
      current: "Текущий",
      trendTab: "Тренд",
      history: "История",
      analysisPeriod: "Период анализа",
      startDate: "Начальная дата",
      endDate: "Конечная дата",
      daysSelected: "дней выбрано",
      windowing: {
        title: "Окно анализа",
        requestedWindow: "Запрошенный диапазон",
        observedWindow: "Диапазон возвращённых наблюдений",
        observationFootprint: "Покрытие наблюдений",
        seriesResolution: "Разрешение временного ряда",
        sampledSeries: "Выборка по точкам",
        sampledSeriesHint:
          "График не является дневным рядом: backend вернул ограниченное число точек внутри диапазона.",
        dailySeries: "Дневной ряд",
        dailySeriesHint: "Точки соответствуют ежедневным значениям в выбранном диапазоне.",
        returnedPoints: "Возвращено точек",
        comparisonTitle: "Сравнение окон",
        requestedBaseline: "Запрошенное базовое окно",
        requestedCurrent: "Запрошенное текущее окно",
        serviceWindowHint:
          "Сравнение подписано по запрошенным окнам. Спутниковый сервис может внутренне расширять поиск снимков при плохом покрытии.",
      },
      quickPresets: {
        sevenDays: "7 дней",
        thirtyDays: "30 дней",
        ninetyDays: "90 дней",
        oneYear: "1 год",
      },
      buttons: {
        analyzeNDVI: "Анализировать данные NDVI",
        getWeatherData: "Получить данные о погоде",
      },
      currentAnalysis: {
        title: "Анализ текущего состояния растительности",
        vegetationHealth: "Здоровье растительности",
        trendDirection: "Направление тренда",
        ndviRange: "Диапазон NDVI",
        variability: "Изменчивость",
        minToMax: "От мин до макс значений",
        fieldUniformity: "Однородность поля",
        managementRecommendations: "Рекомендации по управлению",
      },
      trendAnalysis: {
        title: "Анализ тренда NDVI",
        averageNDVI: "Средний NDVI",
        maximumNDVI: "Максимальный NDVI",
        minimumNDVI: "Минимальный NDVI",
        dataPoints: "Точки данных",
        overallTrend: "Общий тренд",
        changeRate: "Скорость изменения",
        ndviTimeline: "Временная шкала NDVI",
      },
      historicalComparison: {
        title: "Историческое сравнение NDVI",
        date: "Дата",
        meanNDVI: "Средний NDVI",
        minMax: "Мин/Макс",
        healthStatus: "Состояние здоровья",
        stdDev: "Ст. откл.",
        actions: "Действия",
        copyURL: "Копировать URL",
      },
      weatherAnalysis: {
        title: "Анализ влияния погоды",
        dominantWeather: "Преобладающая погода",
        temperatureRange: "Диапазон температур",
        averageDailyRange: "Средний дневной диапазон",
        totalPrecipitation: "Общие осадки",
        overSelectedPeriod: "За выбранный период",
        avgWindSpeed: "Средняя скорость ветра",
        maximumDailyAverage: "Максимальное дневное среднее",
        date: "Дата",
        weather: "Погода",
        temperature: "Температура",
        precipitation: "Осадки",
        windSpeed: "Скорость ветра",
      },
      fieldInfo: {
        title: "Информация о поле",
        fieldName: "Название поля",
        centerCoordinates: "Центральные координаты",
        created: "Создано",
        area: "Площадь",
        polygonPoints: "Точки полигона",
        vertices: "вершин",
        crop: "Культура",
        variety: "Сорт / гибрид",
        season: "Сезон",
        notSpecified: "Не указано",
      },
      operationsContext: {
        cropPlan: "План сезона по культуре",
        benchmarkComparable: "Показываем только сопоставимые поля по культуре и сезону.",
        benchmarkRaw:
          "Сравнение ниже является сырым NDVI-срезом и может вводить в заблуждение, если культуры или сезоны отличаются.",
        benchmarkFiltered: "Неподходящие поля скрыты из рейтинга, чтобы сравнение было честнее.",
        benchmarkMixed:
          "Среди сохранённых полей есть смешение культур или сезонов. Сопоставимость NDVI между ними ограничена.",
      },
      health: {
        excellent: "Отличное",
        good: "Хорошее",
        fair: "Удовлетворительное",
        poor: "Плохое",
        critical: "Критическое",
      },
      trend: {
        improving: "Улучшается",
        stable: "Стабильно",
        declining: "Ухудшается",
      },
      variability: {
        high: "Высокая",
        medium: "Средняя",
        low: "Низкая",
      },
      recommendations: {
        soilTesting: "Рассмотрите анализ почвы для выявления дефицита питательных веществ",
        irrigationCheck: "Оцените эффективность системы орошения",
        pestCheck: "Проверьте на наличие вредителей или болезней",
        weatherMonitoring: "Мониторьте погодные условия на предмет стрессовых факторов",
        fertilizationAdjust: "Рассмотрите корректировку графика удобрений",
        increaseMonitoring: "Увеличьте частоту мониторинга",
        zoneManagement: "Обнаружена высокая изменчивость - рассмотрите зональное управление",
        investigateLowAreas: "Исследуйте области с низкими значениями NDVI",
        maintainPractices: "Поддерживайте текущие методы управления",
        documentStrategies: "Документируйте успешные стратегии для будущего использования",
        targetedNutrients: "Рассмотрите целевое внесение питательных веществ",
        waterManagement: "Оцените методы управления водными ресурсами",
        continueMonitoring: "Продолжайте регулярный мониторинг здоровья растительности",
      },
      errors: {
        noField: "Поле не выбрано. Пожалуйста, сначала настройте поле для просмотра аналитики.",
        ndviError: "Не удалось загрузить аналитику NDVI",
        weatherError: "Не удалось загрузить данные о погоде",
        invalidDateRange: "Диапазон дат должен быть от 1 до 365 дней.",
      },
      rateLimitStatus: "Статус лимита API",
      requestsRemaining: "запросов осталось",
      rateLimitWarning: "Предупреждение о лимите скорости",
    },
    common: {
      loading: "Загрузка...",
      error: "Ошибка",
      today: "Сегодня",
      tomorrow: "Завтра",
      yesterday: "Вчера",
      monday: "Понедельник",
      tuesday: "Вторник",
      wednesday: "Среда",
      thursday: "Четверг",
      friday: "Пятница",
      saturday: "Суббота",
      sunday: "Воскресенье",
      january: "Январь",
      february: "Февраль",
      march: "Март",
      april: "Апрель",
      may: "Май",
      june: "Июнь",
      july: "Июль",
      august: "Август",
      september: "Сентябрь",
      october: "Октябрь",
      november: "Ноябрь",
      december: "Декабрь",
    },
  },
  kk: {
    navigation: {
      fieldSetup: "Даланы баптау",
      mapView: "Карта",
      dashboard: "Басқару панелі",
      currentField: "Ағымдағы дала",
      mapControls: "Картаны басқару",
      analysisControls: "Талдауды басқару",
    },
    fieldSetup: {
      title: "Далаңыздың шекарасын анықтаңыз",
      subtitle: "NDVI және ауа-райы деректерін бақылауды бастау үшін дала шекарасын сызыңыз немесе жүктеңіз.",
      fieldNamePlaceholder: "Дала атауын енгізіңіз...",
      cropMetadataTitle: "Дақыл және маусым",
      uploadGeoJSON: "GeoJSON жүктеу",
      clear: "Тазалау",
      saveField: "Даланы сақтау",
      skipForNow: "Қазір өткізіп жіберу",
      metadata: {
        cropType: "Дақыл",
        seasonYear: "Маусым жылы",
        plantingDate: "Егу күні",
        harvestDate: "Жоспарлы жинау",
        helper:
          "Бұл деректер енді аккаунтта сақталады және crop-aware күнтізбе, салыстыру мен AI талдауды дұрысырақ етеді.",
        cropOptions: {
          wheat: "Бидай",
          barley: "Арпа",
          corn: "Жүгері",
          sunflower: "Күнбағыс",
          canola: "Рапс",
          cotton: "Мақта",
          rice: "Күріш",
          soybean: "Соя",
          other: "Басқа",
        },
      },
      instructions: {
        draw: "Дала шекарасын сызуды бастау үшін басыңыз",
        upload: "Немесе GeoJSON файлын жүктеңіз",
        edit: "Сызғаннан кейін нүктелерді өңдеңіз",
      },
      errors: {
        invalidPolygon: "Жарамсыз көпбұрыш. Көпбұрыштың дұрыс жабылғанына көз жеткізіңіз.",
        invalidGeoJSON: "Жарамсыз GeoJSON көпбұрыш форматы.",
        parseError: "GeoJSON файлын талдау мүмкін болмады.",
        uploadError: "Көпбұрышы бар дұрыс GeoJSON файлын жүктеңіз.",
      },
    },
    mapView: {
      layerMode: "Қабат режимі",
      ndvi: "NDVI",
      weather: "Ауа-райы",
      both: "Екеуі де",
      dataRange: "Деректер ауқымы",
      days: "күн",
      loading: {
        ndvi: "NDVI деректерін жүктеу",
        weather: "Ауа-райы деректерін жүктеу",
        both: "NDVI және ауа-райы деректерін жүктеу",
      },
      legends: {
        ndviScale: "NDVI шкаласы",
        poorVegetation: "Нашар өсімдік",
        healthyVegetation: "Дені сау өсімдік",
        weatherData: "Ауа-райы деректері",
        openMeteoInfo: "Open-Meteo ауа-райы ақпараты",
        date: "Күні",
        dataFrom: "Деректер",
      },
      weatherInfo: {
        temperature: "Температура",
        precipitation: "Жауын-шашын",
        windSpeed: "Жел жылдамдығы",
        weatherInformation: "Ауа-райы туралы ақпарат",
      },
      emptyState: {
        title: "Алдымен даланы таңдаңыз немесе жасаңыз",
        description: "Карта ашылады, бірақ NDVI мен ауа-райы деректерін алу үшін дала шекарасы қажет. Келесі қадамда контурды сақтасаңыз, аналитика бірден пайдалы болады.",
        primaryAction: "Даланы баптауға өту",
        secondaryHint: "Даланы сақтағаннан кейін карта оның шекарасына автоматты түрде жақындайды.",
      },
      errors: {
        noField: "Дала таңдалмаған. Алдымен даланы баптаңыз немесе дала шекарасыз картаны пайдалану үшін өткізіп жіберіңіз.",
        ndviLoadError: "NDVI деректерін жүктеу мүмкін болмады",
        weatherLoadError: "Ауа-райы деректерін жүктеу мүмкін болмады",
      },
    },
    dashboard: {
      title: "Ауыл шаруашылығы аналитикасының басқару панелі",
      subtitle: "Open-Meteo және Google Earth Engine негізінде нақты уақыттағы статистикамен, ауа-райын бақылаумен және тренд талдауымен өсімдік денсаулығының кешенді талдауы.",
      analysisMode: "Талдау режимі",
      current: "Ағымдағы",
      trendTab: "Тренд",
      history: "Тарих",
      analysisPeriod: "Талдау кезеңі",
      startDate: "Басталу күні",
      endDate: "Аяқталу күні",
      daysSelected: "күн таңдалды",
      windowing: {
        title: "Талдау терезесі",
        requestedWindow: "Сұралған ауқым",
        observedWindow: "Қайтарылған бақылаулар ауқымы",
        observationFootprint: "Бақылау қамтуы",
        seriesResolution: "Уақыт қатарының ажыратымдылығы",
        sampledSeries: "Іріктелген нүктелер қатары",
        sampledSeriesHint:
          "График күн сайынғы қатар емес: backend диапазон ішінен шектеулі нүктелерді қайтарды.",
        dailySeries: "Күндік қатар",
        dailySeriesHint: "Нүктелер таңдалған диапазондағы күндік мәндерге сәйкес келеді.",
        returnedPoints: "Қайтарылған нүктелер",
        comparisonTitle: "Терезелерді салыстыру",
        requestedBaseline: "Сұралған базалық терезе",
        requestedCurrent: "Сұралған ағымдағы терезе",
        serviceWindowHint:
          "Салыстыру сұралған терезелер бойынша аталды. Спутниктік сервис қамту нашар болғанда суреттерді ішкі түрде кеңірек іздеуі мүмкін.",
      },
      quickPresets: {
        sevenDays: "7 күн",
        thirtyDays: "30 күн",
        ninetyDays: "90 күн",
        oneYear: "1 жыл",
      },
      buttons: {
        analyzeNDVI: "NDVI деректерін талдау",
        getWeatherData: "Ауа-райы деректерін алу",
      },
      currentAnalysis: {
        title: "Өсімдіктің ағымдағы жай-күйін талдау",
        vegetationHealth: "Өсімдік денсаулығы",
        trendDirection: "Тренд бағыты",
        ndviRange: "NDVI ауқымы",
        variability: "Өзгергіштік",
        minToMax: "Мин-ден макс мәндерге дейін",
        fieldUniformity: "Дала біркелкілігі",
        managementRecommendations: "Басқару ұсыныстары",
      },
      trendAnalysis: {
        title: "NDVI тренд талдауы",
        averageNDVI: "Орташа NDVI",
        maximumNDVI: "Максималды NDVI",
        minimumNDVI: "Минималды NDVI",
        dataPoints: "Деректер нүктелері",
        overallTrend: "Жалпы тренд",
        changeRate: "Өзгеру жылдамдығы",
        ndviTimeline: "NDVI уақыт шкаласы",
      },
      historicalComparison: {
        title: "NDVI тарихи салыстыруы",
        date: "Күні",
        meanNDVI: "Орташа NDVI",
        minMax: "Мин/Макс",
        healthStatus: "Денсаулық жай-күйі",
        stdDev: "Ст. ауытқу",
        actions: "Әрекеттер",
        copyURL: "URL көшіру",
      },
      weatherAnalysis: {
        title: "Ауа-райының әсерін талдау",
        dominantWeather: "Басым ауа-райы",
        temperatureRange: "Температура ауқымы",
        averageDailyRange: "Орташа күндік ауқым",
        totalPrecipitation: "Жалпы жауын-шашын",
        overSelectedPeriod: "Таңдалған кезең бойынша",
        avgWindSpeed: "Орташа жел жылдамдығы",
        maximumDailyAverage: "Максималды күндік орташа",
        date: "Күні",
        weather: "Ауа-райы",
        temperature: "Температура",
        precipitation: "Жауын-шашын",
        windSpeed: "Жел жылдамдығы",
      },
      fieldInfo: {
        title: "Дала туралы ақпарат",
        fieldName: "Дала атауы",
        centerCoordinates: "Орталық координаттар",
        created: "Жасалды",
        area: "Аумағы",
        polygonPoints: "Көпбұрыш нүктелері",
        vertices: "төбе",
        crop: "Дақыл",
        variety: "Сорт / гибрид",
        season: "Маусым",
        notSpecified: "Көрсетілмеген",
      },
      operationsContext: {
        cropPlan: "Дақылға негізделген маусым жоспары",
        benchmarkComparable:
          "Тек дақыл мен маусымы сәйкес келетін алқаптар ғана көрсетіліп тұр.",
        benchmarkRaw:
          "Төмендегі салыстыру шикі NDVI кесіндісі ғана; дақыл не маусым басқа болса, қорытынды жаңылыстыруы мүмкін.",
        benchmarkFiltered:
          "Салыстыру әділірек болуы үшін сәйкес келмейтін алқаптар рейтингтен жасырылды.",
        benchmarkMixed:
          "Сақталған алқаптар арасында әртүрлі дақылдар немесе маусымдар бар. NDVI-ді тура салыстыру шектеулі.",
      },
      health: {
        excellent: "Өте жақсы",
        good: "Жақсы",
        fair: "Қанағаттанарлық",
        poor: "Нашар",
        critical: "Сыни",
      },
      trend: {
        improving: "Жақсарып жатыр",
        stable: "Тұрақты",
        declining: "Нашарлап жатыр",
      },
      variability: {
        high: "Жоғары",
        medium: "Орташа",
        low: "Төмен",
      },
      recommendations: {
        soilTesting: "Қоректік заттардың жетіспеушілігін анықтау үшін топырақ талдауын қарастырыңыз",
        irrigationCheck: "Суару жүйесінің тиімділігін бағалаңыз",
        pestCheck: "Зиянкестер немесе аурулар бар-жоғын тексеріңіз",
        weatherMonitoring: "Стресс факторлары үшін ауа-райы жағдайларын бақылаңыз",
        fertilizationAdjust: "Тыңайтқыш кестесін түзетуді қарастырыңыз",
        increaseMonitoring: "Бақылау жиілігін арттырыңыз",
        zoneManagement: "Жоғары өзгергіштік анықталды - аймақтық басқаруды қарастырыңыз",
        investigateLowAreas: "NDVI мәндері төмен аймақтарды зерттеңіз",
        maintainPractices: "Ағымдағы басқару әдістерін сақтаңыз",
        documentStrategies: "Болашақ пайдалану үшін табысты стратегияларды құжаттаңыз",
        targetedNutrients: "Мақсатты қоректік заттарды енгізуді қарастырыңыз",
        waterManagement: "Су ресурстарын басқару әдістерін бағалаңыз",
        continueMonitoring: "Өсімдік денсаулығын тұрақты бақылауды жалғастырыңыз",
      },
      errors: {
        noField: "Дала таңдалмаған. Аналитиканы көру үшін алдымен даланы баптаңыз.",
        ndviError: "NDVI аналитикасын жүктеу мүмкін болмады",
        weatherError: "Ауа-райы деректерін жүктеу мүмкін болмады",
        invalidDateRange: "Күн ауқымы 1-ден 365 күнге дейін болуы керек.",
      },
      rateLimitStatus: "API шегі мәртебесі",
      requestsRemaining: "сұраныс қалды",
      rateLimitWarning: "Жылдамдық шегі туралы ескерту",
    },
    common: {
      loading: "Жүктелуде...",
      error: "Қате",
      today: "Бүгін",
      tomorrow: "Ертең",
      yesterday: "Кеше",
      monday: "Дүйсенбі",
      tuesday: "Сейсенбі",
      wednesday: "Сәрсенбі",
      thursday: "Бейсенбі",
      friday: "Жұма",
      saturday: "Сенбі",
      sunday: "Жексенбі",
      january: "Қаңтар",
      february: "Ақпан",
      march: "Наурыз",
      april: "Сәуір",
      may: "Мамыр",
      june: "Маусым",
      july: "Шілде",
      august: "Тамыз",
      september: "Қыркүйек",
      october: "Қазан",
      november: "Қараша",
      december: "Желтоқсан",
    },
  },
  en: {
    navigation: {
      fieldSetup: "Field Setup",
      mapView: "Map View",
      dashboard: "Dashboard",
      currentField: "Current Field",
      mapControls: "Map Controls",
      analysisControls: "Analysis Controls",
    },
    fieldSetup: {
      title: "Define Your Field",
      subtitle: "Draw or upload your field boundaries to start monitoring NDVI and weather data.",
      fieldNamePlaceholder: "Enter field name...",
      cropMetadataTitle: "Crop and season",
      uploadGeoJSON: "Upload GeoJSON",
      clear: "Clear",
      saveField: "Save Field",
      skipForNow: "Skip for Now",
      metadata: {
        cropType: "Crop",
        seasonYear: "Season year",
        plantingDate: "Planting date",
        harvestDate: "Expected harvest",
        helper:
          "This metadata now persists with the field and keeps the season calendar, benchmarks, and AI analysis more honest.",
        cropOptions: {
          wheat: "Wheat",
          barley: "Barley",
          corn: "Corn",
          sunflower: "Sunflower",
          canola: "Canola",
          cotton: "Cotton",
          rice: "Rice",
          soybean: "Soybean",
          other: "Other",
        },
      },
      instructions: {
        draw: "Click to start drawing your field boundary",
        upload: "Or upload a GeoJSON file",
        edit: "Edit points after drawing",
      },
      errors: {
        invalidPolygon: "Invalid polygon. Please ensure the polygon is properly closed.",
        invalidGeoJSON: "Invalid GeoJSON polygon format.",
        parseError: "Failed to parse GeoJSON file.",
        uploadError: "Please upload a valid GeoJSON file with a Polygon feature.",
      },
    },
    mapView: {
      layerMode: "Layer Mode",
      ndvi: "NDVI",
      weather: "Weather",
      both: "Both",
      dataRange: "Data Range",
      days: "days",
      loading: {
        ndvi: "Loading NDVI data",
        weather: "Loading weather data",
        both: "Loading NDVI and weather data",
      },
      legends: {
        ndviScale: "NDVI Scale",
        poorVegetation: "Poor vegetation",
        healthyVegetation: "Healthy vegetation",
        weatherData: "Weather Data",
        openMeteoInfo: "Open-Meteo weather information",
        date: "Date",
        dataFrom: "Data",
      },
      weatherInfo: {
        temperature: "Temperature",
        precipitation: "Precipitation",
        windSpeed: "Wind Speed",
        weatherInformation: "Weather Information",
      },
      emptyState: {
        title: "Choose or create a field first",
        description: "The map is ready, but NDVI and weather overlays need a field boundary. Save one in the setup step and the map will become much more useful immediately.",
        primaryAction: "Go to field setup",
        secondaryHint: "Once a field is saved, the map will automatically frame its boundary.",
      },
      errors: {
        noField: "No field selected. Please set up a field first or skip to use map view without field boundaries.",
        ndviLoadError: "Failed to load NDVI data",
        weatherLoadError: "Failed to load weather data",
      },
    },
    dashboard: {
      title: "Advanced Agricultural Analytics Dashboard",
      subtitle: "Comprehensive vegetation health analysis with real-time statistics, weather monitoring, and trend analysis powered by Open-Meteo and Google Earth Engine.",
      analysisMode: "Analysis Mode",
      current: "Current",
      trendTab: "Trend",
      history: "History",
      analysisPeriod: "Analysis Period",
      startDate: "Start Date",
      endDate: "End Date",
      daysSelected: "days selected",
      windowing: {
        title: "Analysis window",
        requestedWindow: "Requested window",
        observedWindow: "Returned observation span",
        observationFootprint: "Observation footprint",
        seriesResolution: "Timeseries resolution",
        sampledSeries: "Sampled series",
        sampledSeriesHint:
          "This chart is not a full daily series: the backend returned a limited set of points within the requested window.",
        dailySeries: "Daily series",
        dailySeriesHint: "Points represent daily values across the selected window.",
        returnedPoints: "Returned points",
        comparisonTitle: "Window comparison",
        requestedBaseline: "Requested baseline window",
        requestedCurrent: "Requested current window",
        serviceWindowHint:
          "Comparison labels use the requested windows. The satellite service may widen imagery search internally when coverage is sparse.",
      },
      quickPresets: {
        sevenDays: "7 Days",
        thirtyDays: "30 Days",
        ninetyDays: "90 Days",
        oneYear: "1 Year",
      },
      buttons: {
        analyzeNDVI: "Analyze NDVI Data",
        getWeatherData: "Get Weather Data",
      },
      currentAnalysis: {
        title: "Current Vegetation Health Analysis",
        vegetationHealth: "Vegetation Health",
        trendDirection: "Trend Direction",
        ndviRange: "NDVI Range",
        variability: "Variability",
        minToMax: "Min to Max values",
        fieldUniformity: "Field uniformity",
        managementRecommendations: "Management Recommendations",
      },
      trendAnalysis: {
        title: "NDVI Trend Analysis",
        averageNDVI: "Average NDVI",
        maximumNDVI: "Maximum NDVI",
        minimumNDVI: "Minimum NDVI",
        dataPoints: "Data Points",
        overallTrend: "Overall Trend",
        changeRate: "Change Rate",
        ndviTimeline: "NDVI Timeline",
      },
      historicalComparison: {
        title: "Historical NDVI Comparison",
        date: "Date",
        meanNDVI: "Mean NDVI",
        minMax: "Min/Max",
        healthStatus: "Health Status",
        stdDev: "Std Dev",
        actions: "Actions",
        copyURL: "Copy URL",
      },
      weatherAnalysis: {
        title: "Weather Impact Analysis",
        dominantWeather: "Dominant Weather",
        temperatureRange: "Temperature Range",
        averageDailyRange: "Average daily range",
        totalPrecipitation: "Total Precipitation",
        overSelectedPeriod: "Over selected period",
        avgWindSpeed: "Avg Wind Speed",
        maximumDailyAverage: "Maximum daily average",
        date: "Date",
        weather: "Weather",
        temperature: "Temperature",
        precipitation: "Precipitation",
        windSpeed: "Wind Speed",
      },
      fieldInfo: {
        title: "Field Information",
        fieldName: "Field Name",
        centerCoordinates: "Center Coordinates",
        created: "Created",
        area: "Area",
        polygonPoints: "Polygon Points",
        vertices: "vertices",
        crop: "Crop",
        variety: "Variety / hybrid",
        season: "Season",
        notSpecified: "Not specified",
      },
      operationsContext: {
        cropPlan: "Crop-aware season plan",
        benchmarkComparable: "Showing only fields that match the current crop and season.",
        benchmarkRaw:
          "The benchmark below is a raw NDVI snapshot and can mislead when crops or seasons do not match.",
        benchmarkFiltered: "Non-comparable fields were hidden to keep the ranking honest.",
        benchmarkMixed:
          "Saved fields include mixed crops or seasons, so direct NDVI ranking between them is limited.",
      },
      health: {
        excellent: "Excellent",
        good: "Good",
        fair: "Fair",
        poor: "Poor",
        critical: "Critical",
      },
      trend: {
        improving: "Improving",
        stable: "Stable",
        declining: "Declining",
      },
      variability: {
        high: "High",
        medium: "Medium",
        low: "Low",
      },
      recommendations: {
        soilTesting: "Consider soil testing to identify nutrient deficiencies",
        irrigationCheck: "Evaluate irrigation system efficiency",
        pestCheck: "Check for pest or disease issues",
        weatherMonitoring: "Monitor weather patterns for stress factors",
        fertilizationAdjust: "Consider adjusting fertilization schedule",
        increaseMonitoring: "Increase monitoring frequency",
        zoneManagement: "High variability detected - consider zone-specific management",
        investigateLowAreas: "Investigate areas with low NDVI values",
        maintainPractices: "Maintain current management practices",
        documentStrategies: "Document successful strategies for future reference",
        targetedNutrients: "Consider targeted nutrient application",
        waterManagement: "Evaluate water management practices",
        continueMonitoring: "Continue monitoring vegetation health regularly",
      },
      errors: {
        noField: "No field selected. Please set up a field first to view analytics.",
        ndviError: "Failed to load NDVI analytics",
        weatherError: "Failed to load weather data",
        invalidDateRange: "Date range must be between 1 and 365 days.",
      },
      rateLimitStatus: "API Rate Limit Status",
      requestsRemaining: "requests remaining",
      rateLimitWarning: "Rate limit warning",
    },
    common: {
      loading: "Loading...",
      error: "Error",
      today: "Today",
      tomorrow: "Tomorrow",
      yesterday: "Yesterday",
      monday: "Monday",
      tuesday: "Tuesday",
      wednesday: "Wednesday",
      thursday: "Thursday",
      friday: "Friday",
      saturday: "Saturday",
      sunday: "Sunday",
      january: "January",
      february: "February",
      march: "March",
      april: "April",
      may: "May",
      june: "June",
      july: "July",
      august: "August",
      september: "September",
      october: "October",
      november: "November",
      december: "December",
    },
  },
};
