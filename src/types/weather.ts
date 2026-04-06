import {
  DateWindowMetadata,
  OpenMeteoDaily,
  WeatherResponse,
} from "./api";

export interface WeatherDay {
  date: string;
  weathercode?: number;
  tempMax: number;
  tempMin: number;
  precipitation: number;
  windSpeed: number;
}

// WMO Weather Codes (for Open-Meteo historical data)
export const WeatherCodes: Record<number, { icon: string; description: string }> = {
  0: { icon: '☀️', description: 'Clear sky' },
  1: { icon: '🌤️', description: 'Mainly clear' },
  2: { icon: '⛅', description: 'Partly cloudy' },
  3: { icon: '☁️', description: 'Overcast' },
  45: { icon: '🌫️', description: 'Fog' },
  48: { icon: '🌫️', description: 'Depositing rime fog' },
  51: { icon: '🌦️', description: 'Light drizzle' },
  53: { icon: '🌦️', description: 'Moderate drizzle' },
  55: { icon: '🌦️', description: 'Dense drizzle' },
  61: { icon: '🌧️', description: 'Slight rain' },
  63: { icon: '🌧️', description: 'Moderate rain' },
  65: { icon: '🌧️', description: 'Heavy rain' },
  66: { icon: '🌨️', description: 'Light freezing rain' },
  67: { icon: '🌨️', description: 'Heavy freezing rain' },
  71: { icon: '❄️', description: 'Slight snow fall' },
  73: { icon: '❄️', description: 'Moderate snow fall' },
  75: { icon: '❄️', description: 'Heavy snow fall' },
  77: { icon: '🌨️', description: 'Snow grains' },
  80: { icon: '🌦️', description: 'Slight rain showers' },
  81: { icon: '🌦️', description: 'Moderate rain showers' },
  82: { icon: '🌦️', description: 'Violent rain showers' },
  85: { icon: '🌨️', description: 'Slight snow showers' },
  86: { icon: '🌨️', description: 'Heavy snow showers' },
  95: { icon: '⛈️', description: 'Thunderstorm' },
  96: { icon: '⛈️', description: 'Thunderstorm with hail' },
  99: { icon: '⛈️', description: 'Thunderstorm with heavy hail' }
};

function compareDateStrings(left: string, right: string) {
  return left.localeCompare(right);
}

function buildEmptyDaily(): OpenMeteoDaily {
  return {
    time: [],
    weathercode: [],
    temperature_2m_max: [],
    temperature_2m_min: [],
    precipitation_sum: [],
    windspeed_10m_max: [],
  };
}

function extractWindowFromDaily(daily: OpenMeteoDaily): DateWindowMetadata | null {
  if (daily.time.length === 0) {
    return null;
  }

  return {
    start_date: daily.time[0],
    end_date: daily.time[daily.time.length - 1],
  };
}

export function filterWeatherResponseByDateWindow(
  response: WeatherResponse,
  startDate: string,
  endDate: string
): WeatherResponse {
  const daily = response.data?.daily;
  if (!daily?.time?.length) {
    return response;
  }

  const indexes = daily.time.reduce<number[]>((acc, date, index) => {
    if (compareDateStrings(date, startDate) >= 0 && compareDateStrings(date, endDate) <= 0) {
      acc.push(index);
    }
    return acc;
  }, []);

  const filteredDaily: OpenMeteoDaily =
    indexes.length === 0
      ? buildEmptyDaily()
      : {
          time: indexes.map((index) => daily.time[index]),
          weathercode: indexes.map((index) => daily.weathercode[index] ?? null),
          temperature_2m_max: indexes.map((index) => daily.temperature_2m_max[index] ?? null),
          temperature_2m_min: indexes.map((index) => daily.temperature_2m_min[index] ?? null),
          precipitation_sum: indexes.map((index) => daily.precipitation_sum[index] ?? null),
          windspeed_10m_max: indexes.map((index) => daily.windspeed_10m_max[index] ?? null),
        };

  return {
    data: {
      daily: filteredDaily,
    },
    metadata: {
      ...(response.metadata ?? {}),
      effective_window: extractWindowFromDaily(filteredDaily),
    },
  };
}

export function mergeWeatherResponses(
  responses: WeatherResponse[],
  requestedWindow: DateWindowMetadata,
  fallbackSource = "hybrid_recent_forecast"
): WeatherResponse {
  const uniqueByDate = new Map<
    string,
    {
      weathercode: number | null;
      temperature_2m_max: number | null;
      temperature_2m_min: number | null;
      precipitation_sum: number | null;
      windspeed_10m_max: number | null;
    }
  >();

  responses.forEach((response) => {
    const daily = response.data?.daily;
    if (!daily?.time?.length) {
      return;
    }

    daily.time.forEach((date, index) => {
      uniqueByDate.set(date, {
        weathercode: daily.weathercode[index] ?? null,
        temperature_2m_max: daily.temperature_2m_max[index] ?? null,
        temperature_2m_min: daily.temperature_2m_min[index] ?? null,
        precipitation_sum: daily.precipitation_sum[index] ?? null,
        windspeed_10m_max: daily.windspeed_10m_max[index] ?? null,
      });
    });
  });

  const mergedDates = [...uniqueByDate.keys()].sort(compareDateStrings);
  const mergedDaily: OpenMeteoDaily = {
    time: mergedDates,
    weathercode: mergedDates.map((date) => uniqueByDate.get(date)?.weathercode ?? null),
    temperature_2m_max: mergedDates.map(
      (date) => uniqueByDate.get(date)?.temperature_2m_max ?? null
    ),
    temperature_2m_min: mergedDates.map(
      (date) => uniqueByDate.get(date)?.temperature_2m_min ?? null
    ),
    precipitation_sum: mergedDates.map(
      (date) => uniqueByDate.get(date)?.precipitation_sum ?? null
    ),
    windspeed_10m_max: mergedDates.map(
      (date) => uniqueByDate.get(date)?.windspeed_10m_max ?? null
    ),
  };

  const firstMetadata = responses.find((response) => response.metadata)?.metadata ?? null;
  const effectiveWindow = extractWindowFromDaily(mergedDaily);

  return {
    data: {
      daily: mergedDaily,
    },
    metadata: {
      source:
        responses
          .map((response) => response.metadata?.source)
          .filter((value): value is string => Boolean(value))
          .join(" + ") || fallbackSource,
      timezone: firstMetadata?.timezone ?? null,
      timezone_abbreviation: firstMetadata?.timezone_abbreviation ?? null,
      utc_offset_seconds: firstMetadata?.utc_offset_seconds ?? null,
      requested_window: requestedWindow,
      effective_window: effectiveWindow,
      segments: responses
        .filter((response) => response.metadata)
        .map((response) => ({
          source: response.metadata?.source ?? fallbackSource,
          requested_window: response.metadata?.requested_window ?? null,
          effective_window: response.metadata?.effective_window ?? null,
        })),
      coverage_note:
        effectiveWindow &&
        (effectiveWindow.start_date !== requestedWindow.start_date ||
          effectiveWindow.end_date !== requestedWindow.end_date)
          ? "Weather coverage differs from the requested calendar window."
          : null,
    },
  };
}

// Convert Open-Meteo weather data to unified format
export function convertOpenMeteoWeatherData(response: WeatherResponse): WeatherDay[] {
  if (!response.data?.daily) return [];
  
  const daily = response.data.daily;
  
  return daily.time.map((date: string, index: number) => ({
    date,
    weathercode: daily.weathercode[index],
    tempMax: daily.temperature_2m_max[index] || 0,
    tempMin: daily.temperature_2m_min[index] || 0,
    precipitation: daily.precipitation_sum[index] || 0,
    windSpeed: daily.windspeed_10m_max[index] || 0,
  }));
}
