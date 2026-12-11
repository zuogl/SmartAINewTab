import type {
  WidgetCurrencyCode,
  WidgetGoogleTrendsGeo,
  WidgetHotSearchLimit,
  WidgetHotSearchPlatform,
} from "@/domain/types";

const CACHE_PREFIX = "smartNewTab.widgetCache.v1.";
const WEATHER_TTL = 20 * 60 * 1_000;
const CURRENCY_TTL = 4 * 60 * 60 * 1_000;
const HOT_SEARCH_TTL = 10 * 60 * 1_000;
const REQUEST_TIMEOUT = 9_000;

export const WEATHER_SERVICE_URL = "https://api.open-meteo.com";
export const WEATHER_GEOCODING_URL = "https://geocoding-api.open-meteo.com";
export const CURRENCY_SERVICE_URL = "https://api.frankfurter.dev";

export interface WeatherDay {
  date: string;
  code: number;
  high: number;
  low: number;
  precipitationProbability: number;
}

export interface WeatherHour {
  time: string;
  temperature: number;
  code: number;
  precipitationProbability: number;
}

export interface GeocodedWeatherLocation {
  id: string;
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

export interface WeatherForecast {
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  code: number;
  updatedAt: string;
  days: WeatherDay[];
  hours?: WeatherHour[];
  temperatureUnit: "°C" | "°F";
  windSpeedUnit: "km/h" | "mph";
}

export interface WeatherRequestOptions {
  provider?: "open-meteo" | "custom";
  customEndpoint?: string;
  units?: "metric" | "imperial";
  forecastDays?: 0 | 3 | 7;
}

export interface CurrencyRate {
  base: WidgetCurrencyCode;
  quote: WidgetCurrencyCode;
  rate: number;
  date: string;
}

export type HotSearchPlatform = WidgetHotSearchPlatform;

export interface HotSearchRequestOptions {
  googleTrendsGeo?: WidgetGoogleTrendsGeo;
}

export function hotSearchServiceUrls(platform: HotSearchPlatform): string[] {
  const urls: Record<HotSearchPlatform, string> = {
    baidu: "https://top.baidu.com",
    bilibili: "https://s.search.bilibili.com",
    weibo: "https://rsshub.yfi.moe",
    zhihu: "https://www.zhihu.com",
    github: "https://api.github.com",
    "hacker-news": "https://hacker-news.firebaseio.com",
    "product-hunt": "https://www.producthunt.com",
    "stack-overflow": "https://api.stackexchange.com",
    "dev-community": "https://dev.to",
    lobsters: "https://lobste.rs",
    "google-trends": "https://trends.google.com",
    "search-engine-land": "https://searchengineland.com",
    "search-engine-journal": "https://www.searchenginejournal.com",
    moz: "https://moz.com",
  };
  return [urls[platform]];
}

export interface HotSearchItem {
  id: string;
  title: string;
  url: string;
  metric?: string;
}

export interface HotSearchFeed {
  platform: HotSearchPlatform;
  updatedAt: number;
  items: HotSearchItem[];
}

export function allHotSearchServiceUrls(
  platforms: readonly HotSearchPlatform[],
): string[] {
  return [
    ...new Set(platforms.flatMap((platform) => hotSearchServiceUrls(platform))),
  ];
}

export function peekCachedHotSearchFeed(
  platform: HotSearchPlatform,
  itemLimit: WidgetHotSearchLimit = 10,
  options: HotSearchRequestOptions = {},
): HotSearchFeed | undefined {
  const limit = itemLimit === "all" ? 50 : itemLimit;
  const variant = platform === "google-trends" ? options.googleTrendsGeo ?? "US" : "default";
  return readCache<HotSearchFeed>(`hot:${platform}:${variant}:${limit}`)?.value;
}

export function convertWithRateMatrix(
  amount: number,
  sourceCurrency: WidgetCurrencyCode,
  targetCurrency: WidgetCurrencyCode,
  base: WidgetCurrencyCode,
  rates: readonly CurrencyRate[],
): number | undefined {
  if (!Number.isFinite(amount)) return undefined;
  if (sourceCurrency === targetCurrency) return amount;
  const rateFromBase = (code: WidgetCurrencyCode): number | undefined => {
    if (code === base) return 1;
    const found = rates.find((item) => item.quote === code && item.base === base);
    return found && Number.isFinite(found.rate) && found.rate > 0 ? found.rate : undefined;
  };
  const sourceRate = rateFromBase(sourceCurrency);
  const targetRate = rateFromBase(targetCurrency);
  if (!sourceRate || !targetRate) return undefined;
  return (amount / sourceRate) * targetRate;
}

export async function searchWeatherLocations(
  query: string,
  language = "zh",
): Promise<GeocodedWeatherLocation[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const params = new URLSearchParams({
    name: trimmed,
    count: "6",
    language: language.startsWith("zh") ? "zh" : language.slice(0, 2) || "en",
    format: "json",
  });
  const payload = await requestJson<{
    results?: Array<{
      id?: number;
      name?: string;
      country?: string;
      admin1?: string;
      latitude?: number;
      longitude?: number;
    }>;
  }>(`${WEATHER_GEOCODING_URL}/v1/search?${params}`);
  return (payload.results ?? [])
    .filter(
      (item): item is Required<Pick<typeof item, "name" | "latitude" | "longitude">> & typeof item =>
        Boolean(item.name) &&
        typeof item.latitude === "number" &&
        Number.isFinite(item.latitude) &&
        typeof item.longitude === "number" &&
        Number.isFinite(item.longitude),
    )
    .map((item) => ({
      id: `geo-${item.id ?? `${item.latitude.toFixed(3)},${item.longitude.toFixed(3)}`}`,
      name: item.name,
      country: item.country ?? "",
      admin1: item.admin1,
      latitude: item.latitude,
      longitude: item.longitude,
    }));
}

export async function loadWeatherForecast(
  latitude: number,
  longitude: number,
  force = false,
  options: WeatherRequestOptions = {},
): Promise<WeatherForecast> {
  const provider = options.provider ?? "open-meteo";
  const units = options.units ?? "metric";
  const forecastDays = options.forecastDays ?? 3;
  const endpoint = provider === "custom"
    ? options.customEndpoint?.trim().replace(/\/+$/, "")
    : `${WEATHER_SERVICE_URL}/v1/forecast`;
  if (!endpoint) throw new Error("请先配置天气自定义接口地址");
  const key = `weather:${provider}:${endpoint}:${latitude.toFixed(3)}:${longitude.toFixed(3)}:${units}:${forecastDays}`;
  return cachedRequest(key, WEATHER_TTL, force, async () => {
    const params = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current:
        "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m",
      hourly:
        "temperature_2m,precipitation_probability,weather_code",
      daily:
        "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
      timezone: "auto",
      forecast_hours: "24",
      forecast_days: String(Math.max(1, forecastDays + 1)),
      ...(units === "imperial"
        ? { temperature_unit: "fahrenheit", wind_speed_unit: "mph" }
        : {}),
    });
    const separator = endpoint.includes("?") ? "&" : "?";
    const payload = await requestJson<{
      current?: {
        time?: string;
        temperature_2m?: number;
        apparent_temperature?: number;
        relative_humidity_2m?: number;
        weather_code?: number;
        wind_speed_10m?: number;
      };
      hourly?: {
        time?: string[];
        temperature_2m?: number[];
        precipitation_probability?: number[];
        weather_code?: number[];
      };
      daily?: {
        time?: string[];
        weather_code?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        precipitation_probability_max?: number[];
      };
      temperature?: number;
      apparentTemperature?: number;
      humidity?: number;
      windSpeed?: number;
      code?: number;
      updatedAt?: string;
      days?: WeatherDay[];
      hours?: WeatherHour[];
    }>(`${endpoint}${separator}${params}`);
    if (provider === "custom" && typeof payload.temperature === "number") {
      return normalizeCustomWeather(payload, units, forecastDays);
    }
    const current = payload.current;
    const daily = payload.daily;
    if (
      typeof current?.temperature_2m !== "number" ||
      !Array.isArray(daily?.time)
    ) {
      throw new Error("天气服务返回了无法识别的数据");
    }
    const hours = Array.isArray(payload.hourly?.time)
      ? payload.hourly.time.slice(0, 24).map((time, index) => ({
          time,
          temperature: numberOr(payload.hourly?.temperature_2m?.[index], current.temperature_2m!),
          code: numberOr(payload.hourly?.weather_code?.[index], numberOr(current.weather_code, 0)),
          precipitationProbability: numberOr(
            payload.hourly?.precipitation_probability?.[index],
            0,
          ),
        }))
      : undefined;
    return {
      temperature: current.temperature_2m,
      apparentTemperature: numberOr(current.apparent_temperature, current.temperature_2m),
      humidity: numberOr(current.relative_humidity_2m, 0),
      windSpeed: numberOr(current.wind_speed_10m, 0),
      code: numberOr(current.weather_code, 0),
      updatedAt: current.time ?? new Date().toISOString(),
      days: daily.time.slice(0, Math.max(1, forecastDays + 1)).map((date, index) => ({
        date,
        code: numberOr(daily.weather_code?.[index], 0),
        high: numberOr(daily.temperature_2m_max?.[index], 0),
        low: numberOr(daily.temperature_2m_min?.[index], 0),
        precipitationProbability: numberOr(
          daily.precipitation_probability_max?.[index],
          0,
        ),
      })),
      ...(hours && hours.length > 0 ? { hours } : {}),
      temperatureUnit: units === "imperial" ? "°F" : "°C",
      windSpeedUnit: units === "imperial" ? "mph" : "km/h",
    };
  });
}

export interface CurrencyRequestOptions {
  provider?: "frankfurter" | "custom";
  customEndpoint?: string;
}

export async function loadCurrencyRate(
  base: WidgetCurrencyCode,
  quote: WidgetCurrencyCode,
  force = false,
  options: CurrencyRequestOptions = {},
): Promise<CurrencyRate> {
  if (base === quote) return { base, quote, rate: 1, date: "即时" };
  const provider = options.provider ?? "frankfurter";
  const endpoint = provider === "custom"
    ? options.customEndpoint?.trim().replace(/\/+$/, "")
    : CURRENCY_SERVICE_URL;
  if (!endpoint) throw new Error("请先配置汇率自定义接口地址");
  return cachedRequest(`currency:${provider}:${endpoint}:${base}:${quote}`, CURRENCY_TTL, force, async () => {
    const customParams = new URLSearchParams({ base, symbols: quote });
    const url = provider === "custom"
      ? `${endpoint}${endpoint.includes("?") ? "&" : "?"}${customParams}`
      : `${endpoint}/v2/rate/${base}/${quote}`;
    const payload = await requestJson<{
      date?: string;
      base?: string;
      quote?: string;
      rate?: number;
      rates?: Partial<Record<WidgetCurrencyCode, number>>;
    }>(url);
    const rate = payload.rate ?? payload.rates?.[quote];
    if (typeof rate !== "number" || !Number.isFinite(rate)) {
      throw new Error("汇率服务返回了无法识别的数据");
    }
    return {
      base,
      quote,
      rate,
      date: payload.date ?? "最近工作日",
    };
  });
}

export async function loadCurrencyRates(
  base: WidgetCurrencyCode,
  quotes: WidgetCurrencyCode[],
  force = false,
  options: CurrencyRequestOptions = {},
): Promise<CurrencyRate[]> {
  const uniqueQuotes = [...new Set(quotes)].filter((quote) => quote !== base);
  if (uniqueQuotes.length <= 1) {
    return Promise.all(uniqueQuotes.map((quote) => loadCurrencyRate(base, quote, force, options)));
  }
  const provider = options.provider ?? "frankfurter";
  const endpoint = provider === "custom"
    ? options.customEndpoint?.trim().replace(/\/+$/, "")
    : CURRENCY_SERVICE_URL;
  if (!endpoint) throw new Error("请先配置汇率自定义接口地址");
  const quoteList = uniqueQuotes.join(",");
  return cachedRequest(
    `currency-multi:${provider}:${endpoint}:${base}:${quoteList}`,
    CURRENCY_TTL,
    force,
    async () => {
      const params = new URLSearchParams(
        provider === "custom"
          ? { base, symbols: quoteList }
          : { base, quotes: quoteList },
      );
      const path = provider === "custom" ? endpoint : `${endpoint}/v2/rates`;
      const payload = await requestJson<
        | Array<{ date?: string; base?: string; quote?: string; rate?: number }>
        | { date?: string; base?: string; rates?: Partial<Record<WidgetCurrencyCode, number>> }
      >(`${path}${path.includes("?") ? "&" : "?"}${params}`);
      const rows = Array.isArray(payload)
        ? payload
        : uniqueQuotes.map((quote) => ({
            date: payload.date,
            base: payload.base,
            quote,
            rate: payload.rates?.[quote],
          }));
      const byQuote = new Map(rows.map((row) => [row.quote, row]));
      return uniqueQuotes.map((quote) => {
        const row = byQuote.get(quote);
        if (typeof row?.rate !== "number" || !Number.isFinite(row.rate)) {
          throw new Error(`汇率服务没有返回 ${quote} 的有效汇率`);
        }
        return {
          base,
          quote,
          rate: row.rate,
          date: row.date ?? "最近工作日",
        };
      });
    },
  );
}

export async function loadHotSearchFeed(
  platform: HotSearchPlatform,
  force = false,
  itemLimit: WidgetHotSearchLimit = 10,
  options: HotSearchRequestOptions = {},
): Promise<HotSearchFeed> {
  const limit = itemLimit === "all" ? 50 : itemLimit;
  const variant = platform === "google-trends" ? options.googleTrendsGeo ?? "US" : "default";
  return cachedRequest(`hot:${platform}:${variant}:${limit}`, HOT_SEARCH_TTL, force, async () => {
    const items = await hotSearchLoaders[platform](limit, options);
    if (items.length === 0) throw new Error("该平台当前没有返回榜单");
    return { platform, updatedAt: Date.now(), items: items.slice(0, limit) };
  });
}

const hotSearchLoaders: Record<
  HotSearchPlatform,
  (limit: number, options: HotSearchRequestOptions) => Promise<HotSearchItem[]>
> = {
  baidu: async () => {
    const payload = await requestJson<{
      data?: {
        cards?: Array<{
          content?: Array<{
            content?: Array<{
              word?: string;
              url?: string;
              index?: number;
              hotScore?: string | number;
            }>;
          }>;
        }>;
      };
    }>("https://top.baidu.com/api/board?platform=wise&tab=realtime");
    const rows = payload.data?.cards
      ?.flatMap((card) => card.content ?? [])
      .flatMap((content) => content.content ?? []) ?? [];
    return rows
      .filter((row): row is typeof row & { word: string } => Boolean(row.word))
      .map((row, index) => ({
        id: `baidu-${index}-${row.word}`,
        title: row.word,
        url: row.url || `https://www.baidu.com/s?wd=${encodeURIComponent(row.word)}`,
        metric: row.hotScore ? compactNumber(Number(row.hotScore)) : undefined,
      }));
  },
  bilibili: async () => {
    const payload = await requestJson<{
      list?: Array<{
        hot_id?: number;
        keyword?: string;
        show_name?: string;
        heat_score?: number;
      }>;
    }>("https://s.search.bilibili.com/main/hotword");
    return (payload.list ?? [])
      .filter((row) => Boolean(row.show_name || row.keyword))
      .map((row, index) => {
        const title = row.show_name || row.keyword || "";
        return {
          id: String(row.hot_id ?? `bilibili-${index}`),
          title,
          url: `https://search.bilibili.com/all?keyword=${encodeURIComponent(title)}`,
          metric: compactNumber(row.heat_score),
        };
      });
  },
  weibo: async (limit) => {
    const xml = await requestText("https://rsshub.yfi.moe/weibo/search/hot", {
      Accept: "application/rss+xml, application/xml;q=0.9",
    });
    return parseRssFeed(xml, "weibo").slice(0, limit);
  },
  zhihu: async () => {
    const payload = await requestJson<{
      hot_search_queries?: Array<{
        query_id?: string;
        query?: string;
        real_query?: string;
        hot?: number;
        hot_show?: string;
      }>;
    }>("https://www.zhihu.com/api/v4/search/hot_search");
    return (payload.hot_search_queries ?? [])
      .filter((row): row is typeof row & { query: string } => Boolean(row.query || row.real_query))
      .map((row, index) => {
        const title = row.real_query || row.query;
        return {
          id: row.query_id || `zhihu-${index}-${title}`,
          title,
          url: `https://www.zhihu.com/search?type=content&q=${encodeURIComponent(title)}`,
          metric: row.hot_show || compactNumber(row.hot),
        };
      });
  },
  github: async (limit) => {
    const since = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10);
    const params = new URLSearchParams({
      q: `created:>${since}`,
      sort: "stars",
      order: "desc",
      per_page: String(Math.min(50, limit)),
    });
    const payload = await requestJson<{
      items?: Array<{
        id?: number;
        full_name?: string;
        html_url?: string;
        stargazers_count?: number;
      }>;
    }>(`https://api.github.com/search/repositories?${params}`, {
      Accept: "application/vnd.github+json",
    });
    return (payload.items ?? [])
      .filter((row): row is typeof row & { full_name: string; html_url: string } =>
        Boolean(row.full_name && row.html_url),
      )
      .map((row) => ({
        id: String(row.id ?? row.full_name),
        title: row.full_name,
        url: row.html_url,
        metric: row.stargazers_count ? `★ ${compactNumber(row.stargazers_count)}` : undefined,
      }));
  },
  "hacker-news": async (limit) => {
    const ids = await requestJson<number[]>(
      "https://hacker-news.firebaseio.com/v0/topstories.json",
    );
    const rows = await Promise.all(
      ids.slice(0, Math.min(50, limit)).map((id) =>
        requestJson<{
          id?: number;
          title?: string;
          url?: string;
          score?: number;
        }>(`https://hacker-news.firebaseio.com/v0/item/${id}.json`),
      ),
    );
    return rows
      .filter((row): row is typeof row & { id: number; title: string } =>
        Boolean(row.id && row.title),
      )
      .map((row) => ({
        id: String(row.id),
        title: row.title,
        url: row.url || `https://news.ycombinator.com/item?id=${row.id}`,
        metric: row.score ? `${row.score} points` : undefined,
      }));
  },
  "product-hunt": async (limit) => {
    const xml = await requestText("https://www.producthunt.com/feed", {
      Accept: "application/atom+xml, application/xml;q=0.9",
    });
    return parseProductHuntFeed(xml).slice(0, limit);
  },
  "stack-overflow": async (limit) => {
    const params = new URLSearchParams({
      site: "stackoverflow",
      sort: "hot",
      order: "desc",
      pagesize: String(Math.min(50, limit)),
    });
    const payload = await requestJson<{
      items?: Array<{
        question_id?: number;
        title?: string;
        link?: string;
        score?: number;
        answer_count?: number;
      }>;
    }>(`https://api.stackexchange.com/2.3/questions?${params}`);
    return (payload.items ?? [])
      .filter((row): row is typeof row & { question_id: number; title: string; link: string } =>
        Boolean(row.question_id && row.title && row.link),
      )
      .map((row) => ({
        id: String(row.question_id),
        title: decodeHtmlText(row.title),
        url: row.link,
        metric: typeof row.score === "number"
          ? `${row.score} votes`
          : typeof row.answer_count === "number"
            ? `${row.answer_count} answers`
            : undefined,
      }));
  },
  "dev-community": async (limit) => {
    const params = new URLSearchParams({
      top: "7",
      per_page: String(Math.min(50, limit)),
    });
    const payload = await requestJson<Array<{
      id?: number;
      title?: string;
      url?: string;
      public_reactions_count?: number;
      comments_count?: number;
    }>>(`https://dev.to/api/articles?${params}`, {
      Accept: "application/vnd.forem.api-v1+json",
    });
    return payload
      .filter((row): row is typeof row & { id: number; title: string; url: string } =>
        Boolean(row.id && row.title && row.url),
      )
      .map((row) => ({
        id: String(row.id),
        title: row.title,
        url: row.url,
        metric: row.public_reactions_count
          ? `♥ ${compactNumber(row.public_reactions_count)}`
          : row.comments_count
            ? `${compactNumber(row.comments_count)} comments`
            : undefined,
      }));
  },
  lobsters: async () => {
    const payload = await requestJson<Array<{
      short_id?: string;
      title?: string;
      url?: string;
      short_id_url?: string;
      score?: number;
      comment_count?: number;
    }>>("https://lobste.rs/hottest.json");
    return payload
      .filter((row): row is typeof row & { short_id: string; title: string; short_id_url: string } =>
        Boolean(row.short_id && row.title && row.short_id_url),
      )
      .map((row) => ({
        id: row.short_id,
        title: row.title,
        url: row.url || row.short_id_url,
        metric: typeof row.score === "number"
          ? `${row.score} pts`
          : typeof row.comment_count === "number"
            ? `${row.comment_count} comments`
            : undefined,
      }));
  },
  "google-trends": async (limit, options) => {
    const geo = options.googleTrendsGeo ?? "US";
    const xml = await requestText(`https://trends.google.com/trending/rss?geo=${geo}`, {
      Accept: "application/rss+xml, application/xml;q=0.9",
    });
    return parseRssFeed(xml, `google-trends-${geo}`, "approx_traffic").slice(0, limit);
  },
  "search-engine-land": async (limit) => {
    const xml = await requestText("https://searchengineland.com/feed", {
      Accept: "application/rss+xml, application/xml;q=0.9",
    });
    return parseRssFeed(xml, "search-engine-land", "pubDate").slice(0, limit);
  },
  "search-engine-journal": async (limit) => {
    const xml = await requestText("https://www.searchenginejournal.com/feed/", {
      Accept: "application/rss+xml, application/xml;q=0.9",
    });
    return parseRssFeed(xml, "search-engine-journal", "pubDate").slice(0, limit);
  },
  moz: async (limit) => {
    const xml = await requestText("https://moz.com/blog/feed", {
      Accept: "application/rss+xml, application/xml;q=0.9",
    });
    return parseRssFeed(xml, "moz", "pubDate").slice(0, limit);
  },
};

function parseRssFeed(xml: string, source: string, metricLocalName?: string): HotSearchItem[] {
  const document = new DOMParser().parseFromString(xml, "application/xml");
  if (document.querySelector("parsererror")) {
    throw new Error("榜单订阅源返回了无法识别的内容");
  }
  return Array.from(document.getElementsByTagName("item"))
    .map((item, index): HotSearchItem | undefined => {
      const children = Array.from(item.children);
      const text = (localName: string) =>
        children.find((child) => child.localName === localName)?.textContent?.trim() ?? "";
      const title = decodeHtmlText(text("title"));
      const url = text("link");
      if (!title || !url) return undefined;
      const rawMetric = metricLocalName ? text(metricLocalName) : "";
      const metric = metricLocalName === "pubDate" ? shortFeedDate(rawMetric) : rawMetric || undefined;
      return {
        id: text("guid") || `${source}-${index}-${title}`,
        title,
        url,
        ...(metric ? { metric } : {}),
      };
    })
    .filter((item): item is HotSearchItem => Boolean(item));
}

function shortFeedDate(value: string): string | undefined {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString().slice(5, 10);
}

function parseProductHuntFeed(xml: string): HotSearchItem[] {
  const document = new DOMParser().parseFromString(xml, "application/xml");
  if (document.querySelector("parsererror")) {
    throw new Error("Product Hunt 榜单返回了无法识别的内容");
  }
  return Array.from(document.getElementsByTagNameNS("*", "entry"))
    .map((entry, index) => {
      const children = Array.from(entry.children);
      const text = (localName: string) =>
        children.find((child) => child.localName === localName)?.textContent?.trim() ?? "";
      const link = children.find((child) =>
        child.localName === "link" && child.getAttribute("rel") === "alternate",
      )?.getAttribute("href") ?? "";
      const title = text("title");
      if (!title || !link) return undefined;
      return {
        id: text("id") || `product-hunt-${index}-${title}`,
        title,
        url: link,
      };
    })
    .filter((item): item is HotSearchItem => Boolean(item));
}

function normalizeCustomWeather(
  payload: {
    temperature?: number;
    apparentTemperature?: number;
    humidity?: number;
    windSpeed?: number;
    code?: number;
    updatedAt?: string;
    days?: WeatherDay[];
  },
  units: "metric" | "imperial",
  forecastDays: number,
): WeatherForecast {
  if (typeof payload.temperature !== "number" || !Number.isFinite(payload.temperature)) {
    throw new Error("天气服务返回了无法识别的数据");
  }
  return {
    temperature: payload.temperature,
    apparentTemperature: numberOr(payload.apparentTemperature, payload.temperature),
    humidity: numberOr(payload.humidity, 0),
    windSpeed: numberOr(payload.windSpeed, 0),
    code: numberOr(payload.code, 0),
    updatedAt: payload.updatedAt ?? new Date().toISOString(),
    days: (payload.days ?? []).slice(0, Math.max(1, forecastDays + 1)).filter((day) =>
      typeof day.date === "string" &&
      typeof day.code === "number" &&
      typeof day.high === "number" &&
      typeof day.low === "number" &&
      typeof day.precipitationProbability === "number"),
    temperatureUnit: units === "imperial" ? "°F" : "°C",
    windSpeedUnit: units === "imperial" ? "mph" : "km/h",
  };
}

async function requestJson<T>(url: string, headers?: Record<string, string>): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
  try {
    const response = await fetch(url, {
      method: "GET",
      credentials: "omit",
      headers,
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`远程服务请求失败（${response.status}）`);
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("远程服务响应超时");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function requestText(url: string, headers?: Record<string, string>): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
  try {
    const response = await fetch(url, {
      method: "GET",
      credentials: "omit",
      headers,
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`远程服务请求失败（${response.status}）`);
    return await response.text();
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("远程服务响应超时");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function cachedRequest<T>(
  key: string,
  ttl: number,
  force: boolean,
  loader: () => Promise<T>,
): Promise<T> {
  if (!force) {
    const cached = readCache<T>(key);
    if (cached && Date.now() - cached.savedAt < ttl) return cached.value;
  }
  try {
    const value = await loader();
    writeCache(key, value);
    return value;
  } catch (error) {
    const stale = readCache<T>(key);
    if (stale) return stale.value;
    throw error;
  }
}

function readCache<T>(key: string): { savedAt: number; value: T } | undefined {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as { savedAt?: number; value?: T };
    if (typeof parsed.savedAt !== "number" || parsed.value === undefined) return undefined;
    return { savedAt: parsed.savedAt, value: parsed.value };
  } catch {
    return undefined;
  }
}

function writeCache<T>(key: string, value: T) {
  try {
    localStorage.setItem(
      `${CACHE_PREFIX}${key}`,
      JSON.stringify({ savedAt: Date.now(), value }),
    );
  } catch {
    // Widgets still work when cache storage is unavailable.
  }
}

function numberOr(value: number | undefined, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function compactNumber(value?: number) {
  if (!value) return undefined;
  return new Intl.NumberFormat("zh-CN", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function decodeHtmlText(value: string): string {
  const document = new DOMParser().parseFromString(value, "text/html");
  return document.documentElement.textContent?.trim() || value;
}
