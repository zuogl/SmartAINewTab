import type {
  WidgetCalendarPreferences,
  WidgetCurrencyCode,
  WidgetCurrencyPreferences,
  WidgetDisplayOptions,
  WidgetHolidayRegion,
  WidgetGoogleTrendsGeo,
  WidgetHotSearchPlatform,
  WidgetHotSearchPreferences,
  WidgetId,
  WidgetPreferences,
  WidgetSize,
  WidgetWeatherPreferences,
  WidgetWeatherLocationId,
  WidgetWeatherSavedCity,
  WidgetWorldClockId,
  WidgetWorldClockPreferences,
} from "./types";

export const MIN_ACTIVE_WIDGETS = 2;
export const MAX_ACTIVE_WIDGETS = 6;

export interface WidgetDefinition {
  id: WidgetId;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  dataSource: "local" | "remote" | "mixed";
}

export const WIDGET_DEFINITIONS: WidgetDefinition[] = [
  {
    id: "weather",
    title: "天气预报",
    titleEn: "Weather",
    description: "当前天气与未来三天预报",
    descriptionEn: "Current conditions and a three-day forecast",
    dataSource: "remote",
  },
  {
    id: "calendar",
    title: "日历与待办",
    titleEn: "Calendar & Tasks",
    description: "今天议程、逾期任务与地区节日",
    descriptionEn: "Today plan, overdue tasks, and regional holidays",
    dataSource: "local",
  },
  {
    id: "world-clock",
    title: "世界时间",
    titleEn: "World Clocks",
    description: "同时查看多个国家和地区时间",
    descriptionEn: "View time across multiple regions",
    dataSource: "local",
  },
  {
    id: "currency",
    title: "货币换算",
    titleEn: "Currency",
    description: "常用货币实时参考汇率换算",
    descriptionEn: "Reference exchange rates for common currencies",
    dataSource: "remote",
  },
  {
    id: "hot-search",
    title: "多平台热搜",
    titleEn: "Trending",
    description: "国内、全球与 SEO 出海趋势",
    descriptionEn: "China, global, and SEO trends",
    dataSource: "remote",
  },
  {
    id: "bookmark-stats",
    title: "书签概览",
    titleEn: "Bookmark Overview",
    description: "大分类、分组和待整理数量",
    descriptionEn: "Categories, groups, and items to organize",
    dataSource: "local",
  },
  {
    id: "ai-progress",
    title: "AI 整理进度",
    titleEn: "AI Progress",
    description: "最近一次标签任务和覆盖率",
    descriptionEn: "Latest tagging task and coverage",
    dataSource: "local",
  },
  {
    id: "bookmark-health",
    title: "书签健康",
    titleEn: "Bookmark Health",
    description: "重复链接、死链与最近体检覆盖率",
    descriptionEn: "Duplicates, dead links, and scan coverage",
    dataSource: "mixed",
  },
  {
    id: "recent-bookmarks",
    title: "最近收藏",
    titleEn: "Recent Bookmarks",
    description: "快速打开最近加入的书签",
    descriptionEn: "Quickly open recently added bookmarks",
    dataSource: "local",
  },
  {
    id: "tag-overview",
    title: "标签雷达",
    titleEn: "Tag Radar",
    description: "当前使用最频繁的标签",
    descriptionEn: "Most frequently used tags",
    dataSource: "local",
  },
  {
    id: "focus-timer",
    title: "专注计时",
    titleEn: "Focus Timer",
    description: "内置 25 分钟番茄钟",
    descriptionEn: "Built-in 25-minute focus timer",
    dataSource: "local",
  },
  {
    id: "quick-note",
    title: "快捷便签",
    titleEn: "Quick Note",
    description: "随手记录并保存在本机",
    descriptionEn: "Capture a note and keep it locally",
    dataSource: "local",
  },
  {
    id: "daily-quote",
    title: "古籍警句",
    titleEn: "Daily Classic",
    description: "每日一条中国古籍原文",
    descriptionEn: "A daily quotation from a Chinese classic",
    dataSource: "local",
  },
];

export const HOT_SEARCH_PLATFORMS: Array<{
  id: WidgetHotSearchPlatform;
  group: "china" | "global" | "seo";
  label: string;
  labelEn: string;
  shortLabel: string;
  shortLabelEn: string;
}> = [
  { id: "baidu", group: "china", label: "百度热搜", labelEn: "Baidu Trends", shortLabel: "百度", shortLabelEn: "Baidu" },
  { id: "bilibili", group: "china", label: "B站热门", labelEn: "Bilibili Trending", shortLabel: "B站", shortLabelEn: "Bilibili" },
  { id: "weibo", group: "china", label: "微博热搜", labelEn: "Weibo Trends", shortLabel: "微博", shortLabelEn: "Weibo" },
  { id: "zhihu", group: "china", label: "知乎热搜", labelEn: "Zhihu Trends", shortLabel: "知乎", shortLabelEn: "Zhihu" },
  { id: "github", group: "global", label: "GitHub 热门仓库", labelEn: "GitHub Trending", shortLabel: "GitHub", shortLabelEn: "GitHub" },
  { id: "hacker-news", group: "global", label: "Hacker News 热门", labelEn: "Hacker News", shortLabel: "HN", shortLabelEn: "HN" },
  { id: "product-hunt", group: "global", label: "Product Hunt 新品", labelEn: "Product Hunt", shortLabel: "PH", shortLabelEn: "PH" },
  { id: "stack-overflow", group: "global", label: "Stack Overflow 热门", labelEn: "Stack Overflow", shortLabel: "Stack", shortLabelEn: "Stack" },
  { id: "dev-community", group: "global", label: "DEV 热门文章", labelEn: "DEV Community", shortLabel: "DEV", shortLabelEn: "DEV" },
  { id: "lobsters", group: "global", label: "Lobsters 热门", labelEn: "Lobsters", shortLabel: "Lobsters", shortLabelEn: "Lobsters" },
  { id: "google-trends", group: "seo", label: "Google Trends 搜索趋势", labelEn: "Google Search Trends", shortLabel: "Trends", shortLabelEn: "Trends" },
  { id: "search-engine-land", group: "seo", label: "Search Engine Land", labelEn: "Search Engine Land", shortLabel: "SEL", shortLabelEn: "SEL" },
  { id: "search-engine-journal", group: "seo", label: "Search Engine Journal", labelEn: "Search Engine Journal", shortLabel: "SEJ", shortLabelEn: "SEJ" },
  { id: "moz", group: "seo", label: "Moz SEO", labelEn: "Moz SEO", shortLabel: "Moz", shortLabelEn: "Moz" },
];

export const GOOGLE_TRENDS_REGIONS: Array<{ code: WidgetGoogleTrendsGeo; label: string; labelEn: string }> = [
  { code: "US", label: "美国", labelEn: "United States" },
  { code: "GB", label: "英国", labelEn: "United Kingdom" },
  { code: "CA", label: "加拿大", labelEn: "Canada" },
  { code: "AU", label: "澳大利亚", labelEn: "Australia" },
  { code: "IN", label: "印度", labelEn: "India" },
  { code: "SG", label: "新加坡", labelEn: "Singapore" },
  { code: "JP", label: "日本", labelEn: "Japan" },
  { code: "DE", label: "德国", labelEn: "Germany" },
  { code: "FR", label: "法国", labelEn: "France" },
  { code: "BR", label: "巴西", labelEn: "Brazil" },
  { code: "MX", label: "墨西哥", labelEn: "Mexico" },
];

export const DEFAULT_ACTIVE_WIDGET_IDS: WidgetId[] = [
  "weather",
  "calendar",
  "world-clock",
  "currency",
  "hot-search",
  "bookmark-stats",
];

export const WEATHER_LOCATIONS: Array<{
  id: WidgetWeatherLocationId;
  label: string;
  labelEn: string;
  country: string;
  countryEn: string;
  latitude: number;
  longitude: number;
}> = [
  { id: "beijing", label: "北京", labelEn: "Beijing", country: "中国", countryEn: "China", latitude: 39.9042, longitude: 116.4074 },
  { id: "shanghai", label: "上海", labelEn: "Shanghai", country: "中国", countryEn: "China", latitude: 31.2304, longitude: 121.4737 },
  { id: "shenzhen", label: "深圳", labelEn: "Shenzhen", country: "中国", countryEn: "China", latitude: 22.5431, longitude: 114.0579 },
  { id: "hangzhou", label: "杭州", labelEn: "Hangzhou", country: "中国", countryEn: "China", latitude: 30.2741, longitude: 120.1551 },
  { id: "guangzhou", label: "广州", labelEn: "Guangzhou", country: "中国", countryEn: "China", latitude: 23.1291, longitude: 113.2644 },
  { id: "chengdu", label: "成都", labelEn: "Chengdu", country: "中国", countryEn: "China", latitude: 30.5728, longitude: 104.0668 },
  { id: "nanjing", label: "南京", labelEn: "Nanjing", country: "中国", countryEn: "China", latitude: 32.0603, longitude: 118.7969 },
  { id: "wuhan", label: "武汉", labelEn: "Wuhan", country: "中国", countryEn: "China", latitude: 30.5928, longitude: 114.3055 },
  { id: "suzhou", label: "苏州", labelEn: "Suzhou", country: "中国", countryEn: "China", latitude: 31.299, longitude: 120.5853 },
  { id: "chongqing", label: "重庆", labelEn: "Chongqing", country: "中国", countryEn: "China", latitude: 29.563, longitude: 106.5516 },
  { id: "xian", label: "西安", labelEn: "Xi'an", country: "中国", countryEn: "China", latitude: 34.3416, longitude: 108.9398 },
  { id: "hong-kong", label: "香港", labelEn: "Hong Kong", country: "中国", countryEn: "China", latitude: 22.3193, longitude: 114.1694 },
  { id: "taipei", label: "台北", labelEn: "Taipei", country: "中国台湾", countryEn: "Taiwan", latitude: 25.033, longitude: 121.5654 },
  { id: "singapore", label: "新加坡", labelEn: "Singapore", country: "新加坡", countryEn: "Singapore", latitude: 1.3521, longitude: 103.8198 },
  { id: "bangkok", label: "曼谷", labelEn: "Bangkok", country: "泰国", countryEn: "Thailand", latitude: 13.7563, longitude: 100.5018 },
  { id: "tokyo", label: "东京", labelEn: "Tokyo", country: "日本", countryEn: "Japan", latitude: 35.6762, longitude: 139.6503 },
  { id: "seoul", label: "首尔", labelEn: "Seoul", country: "韩国", countryEn: "South Korea", latitude: 37.5665, longitude: 126.978 },
  { id: "delhi", label: "德里", labelEn: "Delhi", country: "印度", countryEn: "India", latitude: 28.6139, longitude: 77.209 },
  { id: "dubai", label: "迪拜", labelEn: "Dubai", country: "阿联酋", countryEn: "United Arab Emirates", latitude: 25.2048, longitude: 55.2708 },
  { id: "london", label: "伦敦", labelEn: "London", country: "英国", countryEn: "United Kingdom", latitude: 51.5072, longitude: -0.1276 },
  { id: "paris", label: "巴黎", labelEn: "Paris", country: "法国", countryEn: "France", latitude: 48.8566, longitude: 2.3522 },
  { id: "berlin", label: "柏林", labelEn: "Berlin", country: "德国", countryEn: "Germany", latitude: 52.52, longitude: 13.405 },
  { id: "frankfurt", label: "法兰克福", labelEn: "Frankfurt", country: "德国", countryEn: "Germany", latitude: 50.1109, longitude: 8.6821 },
  { id: "moscow", label: "莫斯科", labelEn: "Moscow", country: "俄罗斯", countryEn: "Russia", latitude: 55.7558, longitude: 37.6173 },
  { id: "cairo", label: "开罗", labelEn: "Cairo", country: "埃及", countryEn: "Egypt", latitude: 30.0444, longitude: 31.2357 },
  { id: "johannesburg", label: "约翰内斯堡", labelEn: "Johannesburg", country: "南非", countryEn: "South Africa", latitude: -26.2041, longitude: 28.0473 },
  { id: "new-york", label: "纽约", labelEn: "New York", country: "美国", countryEn: "United States", latitude: 40.7128, longitude: -74.006 },
  { id: "san-francisco", label: "旧金山", labelEn: "San Francisco", country: "美国", countryEn: "United States", latitude: 37.7749, longitude: -122.4194 },
  { id: "los-angeles", label: "洛杉矶", labelEn: "Los Angeles", country: "美国", countryEn: "United States", latitude: 34.0522, longitude: -118.2437 },
  { id: "toronto", label: "多伦多", labelEn: "Toronto", country: "加拿大", countryEn: "Canada", latitude: 43.6532, longitude: -79.3832 },
  { id: "mexico-city", label: "墨西哥城", labelEn: "Mexico City", country: "墨西哥", countryEn: "Mexico", latitude: 19.4326, longitude: -99.1332 },
  { id: "sao-paulo", label: "圣保罗", labelEn: "São Paulo", country: "巴西", countryEn: "Brazil", latitude: -23.5505, longitude: -46.6333 },
  { id: "sydney", label: "悉尼", labelEn: "Sydney", country: "澳大利亚", countryEn: "Australia", latitude: -33.8688, longitude: 151.2093 },
  { id: "custom", label: "自定义坐标", labelEn: "Custom coordinates", country: "", countryEn: "", latitude: 0, longitude: 0 },
];

export const WORLD_CLOCKS: Array<{
  id: WidgetWorldClockId;
  city: string;
  cityEn: string;
  zone: string;
  flag: string;
}> = [
  { id: "shanghai", city: "上海", cityEn: "Shanghai", zone: "Asia/Shanghai", flag: "CN" },
  { id: "beijing", city: "北京", cityEn: "Beijing", zone: "Asia/Shanghai", flag: "CN" },
  { id: "hong-kong", city: "香港", cityEn: "Hong Kong", zone: "Asia/Hong_Kong", flag: "HK" },
  { id: "taipei", city: "台北", cityEn: "Taipei", zone: "Asia/Taipei", flag: "TW" },
  { id: "tokyo", city: "东京", cityEn: "Tokyo", zone: "Asia/Tokyo", flag: "JP" },
  { id: "seoul", city: "首尔", cityEn: "Seoul", zone: "Asia/Seoul", flag: "KR" },
  { id: "singapore", city: "新加坡", cityEn: "Singapore", zone: "Asia/Singapore", flag: "SG" },
  { id: "bangkok", city: "曼谷", cityEn: "Bangkok", zone: "Asia/Bangkok", flag: "TH" },
  { id: "jakarta", city: "雅加达", cityEn: "Jakarta", zone: "Asia/Jakarta", flag: "ID" },
  { id: "delhi", city: "德里", cityEn: "Delhi", zone: "Asia/Kolkata", flag: "IN" },
  { id: "dubai", city: "迪拜", cityEn: "Dubai", zone: "Asia/Dubai", flag: "AE" },
  { id: "utc", city: "协调世界时", cityEn: "UTC", zone: "UTC", flag: "UTC" },
  { id: "london", city: "伦敦", cityEn: "London", zone: "Europe/London", flag: "GB" },
  { id: "paris", city: "巴黎", cityEn: "Paris", zone: "Europe/Paris", flag: "FR" },
  { id: "berlin", city: "柏林", cityEn: "Berlin", zone: "Europe/Berlin", flag: "DE" },
  { id: "frankfurt", city: "法兰克福", cityEn: "Frankfurt", zone: "Europe/Berlin", flag: "DE" },
  { id: "amsterdam", city: "阿姆斯特丹", cityEn: "Amsterdam", zone: "Europe/Amsterdam", flag: "NL" },
  { id: "moscow", city: "莫斯科", cityEn: "Moscow", zone: "Europe/Moscow", flag: "RU" },
  { id: "cairo", city: "开罗", cityEn: "Cairo", zone: "Africa/Cairo", flag: "EG" },
  { id: "johannesburg", city: "约翰内斯堡", cityEn: "Johannesburg", zone: "Africa/Johannesburg", flag: "ZA" },
  { id: "new-york", city: "纽约", cityEn: "New York", zone: "America/New_York", flag: "US" },
  { id: "san-francisco", city: "旧金山", cityEn: "San Francisco", zone: "America/Los_Angeles", flag: "US" },
  { id: "los-angeles", city: "洛杉矶", cityEn: "Los Angeles", zone: "America/Los_Angeles", flag: "US" },
  { id: "toronto", city: "多伦多", cityEn: "Toronto", zone: "America/Toronto", flag: "CA" },
  { id: "vancouver", city: "温哥华", cityEn: "Vancouver", zone: "America/Vancouver", flag: "CA" },
  { id: "mexico-city", city: "墨西哥城", cityEn: "Mexico City", zone: "America/Mexico_City", flag: "MX" },
  { id: "sao-paulo", city: "圣保罗", cityEn: "São Paulo", zone: "America/Sao_Paulo", flag: "BR" },
  { id: "sydney", city: "悉尼", cityEn: "Sydney", zone: "Australia/Sydney", flag: "AU" },
];

export const WIDGET_CURRENCIES: Array<{
  code: WidgetCurrencyCode;
  label: string;
  labelEn: string;
  symbol: string;
}> = [
  { code: "CNY", label: "人民币", labelEn: "Chinese yuan", symbol: "¥" },
  { code: "USD", label: "美元", labelEn: "US dollar", symbol: "$" },
  { code: "EUR", label: "欧元", labelEn: "Euro", symbol: "€" },
  { code: "GBP", label: "英镑", labelEn: "British pound", symbol: "£" },
  { code: "JPY", label: "日元", labelEn: "Japanese yen", symbol: "¥" },
  { code: "HKD", label: "港币", labelEn: "Hong Kong dollar", symbol: "HK$" },
  { code: "SGD", label: "新加坡元", labelEn: "Singapore dollar", symbol: "S$" },
  { code: "KRW", label: "韩元", labelEn: "South Korean won", symbol: "₩" },
  { code: "INR", label: "印度卢比", labelEn: "Indian rupee", symbol: "₹" },
  { code: "CAD", label: "加拿大元", labelEn: "Canadian dollar", symbol: "C$" },
  { code: "AUD", label: "澳大利亚元", labelEn: "Australian dollar", symbol: "A$" },
  { code: "NZD", label: "新西兰元", labelEn: "New Zealand dollar", symbol: "NZ$" },
  { code: "CHF", label: "瑞士法郎", labelEn: "Swiss franc", symbol: "CHF" },
  { code: "SEK", label: "瑞典克朗", labelEn: "Swedish krona", symbol: "kr" },
  { code: "NOK", label: "挪威克朗", labelEn: "Norwegian krone", symbol: "kr" },
  { code: "DKK", label: "丹麦克朗", labelEn: "Danish krone", symbol: "kr" },
  { code: "PLN", label: "波兰兹罗提", labelEn: "Polish złoty", symbol: "zł" },
  { code: "BRL", label: "巴西雷亚尔", labelEn: "Brazilian real", symbol: "R$" },
  { code: "MXN", label: "墨西哥比索", labelEn: "Mexican peso", symbol: "MX$" },
  { code: "ZAR", label: "南非兰特", labelEn: "South African rand", symbol: "R" },
];

const DEFAULT_WIDGET_SIZES = Object.fromEntries(
  WIDGET_DEFINITIONS.map((widget) => [widget.id, "compact"]),
) as Record<WidgetId, WidgetSize>;

const DEFAULT_WEATHER: WidgetWeatherPreferences = {
  locationId: "shanghai",
  customLocation: { name: "", country: "", latitude: 0, longitude: 0 },
  pinnedCities: [],
  provider: "open-meteo",
  customEndpoint: "",
  units: "metric",
  forecastDays: 3,
  showDetails: true,
};

const DEFAULT_CALENDAR: WidgetCalendarPreferences = {
  view: "month",
  weekStartsOn: "locale",
  holidayRegion: "auto",
  showWeekNumbers: false,
  taskSort: "priority-time",
  showCompleted: false,
  showOverdue: true,
  defaultReminderMinutes: 15,
  todos: [],
};

const DEFAULT_WORLD_CLOCK: WidgetWorldClockPreferences = {
  clockIds: ["shanghai", "tokyo", "london", "new-york"],
  style: "digital",
  hourCycle: "auto",
  showDate: true,
  showRelativeOffset: true,
};

const DEFAULT_CURRENCY: WidgetCurrencyPreferences = {
  base: "CNY",
  quotes: ["USD", "EUR", "JPY"],
  provider: "frankfurter",
  customEndpoint: "",
  defaultAmount: 100,
};

const DEFAULT_HOT_SEARCH: WidgetHotSearchPreferences = {
  platforms: HOT_SEARCH_PLATFORMS.map((platform) => platform.id),
  defaultPlatform: "baidu",
  itemLimit: 10,
  googleTrendsGeo: "US",
};

const LEGACY_DEFAULT_HOT_SEARCH_PLATFORM_SETS: WidgetHotSearchPlatform[][] = [
  ["baidu", "bilibili", "github", "hacker-news"],
  ["baidu", "bilibili", "github", "hacker-news", "product-hunt", "stack-overflow", "dev-community", "lobsters"],
];

function isLegacyDefaultHotSearchPlatforms(platforms: unknown[]): boolean {
  return LEGACY_DEFAULT_HOT_SEARCH_PLATFORM_SETS.some((legacy) =>
    platforms.length === legacy.length && legacy.every((platform) => platforms.includes(platform)));
}

const DEFAULT_DISPLAY_OPTIONS: WidgetDisplayOptions = {
  bookmarkStatsShowCoverage: true,
  aiProgressShowUpdatedAt: true,
  bookmarkHealthShowDetails: true,
  recentBookmarkLimit: 5,
  tagLimit: 12,
  focusMinutes: 25,
  quickNoteMaxLength: 800,
  dailyQuoteShowSource: true,
  dailyQuoteCollection: "auto",
};

export const DEFAULT_WIDGET_PREFERENCES: WidgetPreferences = {
  enabled: true,
  activeIds: DEFAULT_ACTIVE_WIDGET_IDS,
  sizes: DEFAULT_WIDGET_SIZES,
  weather: DEFAULT_WEATHER,
  calendar: DEFAULT_CALENDAR,
  worldClock: DEFAULT_WORLD_CLOCK,
  currency: DEFAULT_CURRENCY,
  hotSearch: DEFAULT_HOT_SEARCH,
  display: DEFAULT_DISPLAY_OPTIONS,
  weatherLocationId: "shanghai",
  currencyBase: "CNY",
  currencyQuote: "USD",
};

export function normalizeWidgetPreferences(
  value?: Partial<WidgetPreferences>,
): WidgetPreferences {
  const allowed = new Set(WIDGET_DEFINITIONS.map((widget) => widget.id));
  const requestedActiveIds = Array.isArray(value?.activeIds)
    ? value.activeIds
    : DEFAULT_ACTIVE_WIDGET_IDS;
  const requested = [...new Set(requestedActiveIds)].filter(
    (id): id is WidgetId => allowed.has(id as WidgetId),
  );
  const activeIds = [...requested];
  for (const fallback of DEFAULT_ACTIVE_WIDGET_IDS) {
    if (activeIds.length >= MIN_ACTIVE_WIDGETS) break;
    if (!activeIds.includes(fallback)) activeIds.push(fallback);
  }
  const weatherInput = value?.weather as Partial<WidgetWeatherPreferences> | undefined;
  const requestedLocation = weatherInput?.locationId ?? value?.weatherLocationId;
  const validLocation = WEATHER_LOCATIONS.some((location) => location.id === requestedLocation);
  const validCurrency = (currency: unknown): currency is WidgetCurrencyCode =>
    WIDGET_CURRENCIES.some((item) => item.code === currency);
  const currencyInput = value?.currency as Partial<WidgetCurrencyPreferences> | undefined;
  const currencyBase = validCurrency(currencyInput?.base ?? value?.currencyBase)
    ? (currencyInput?.base ?? value?.currencyBase) as WidgetCurrencyCode
    : DEFAULT_CURRENCY.base;
  const requestedQuotes = Array.isArray(currencyInput?.quotes)
    ? currencyInput.quotes
    : value?.currencyQuote
      ? [value.currencyQuote]
      : [];
  const currencyQuotes = [...new Set(requestedQuotes)]
    .filter((currency): currency is WidgetCurrencyCode => validCurrency(currency) && currency !== currencyBase)
    .slice(0, 8);
  if (currencyQuotes.length === 0) currencyQuotes.push(currencyBase === "USD" ? "CNY" : "USD");
  const sizesInput = value?.sizes && typeof value.sizes === "object"
    ? value.sizes as Partial<Record<WidgetId, WidgetSize>>
    : {};
  const sizes = Object.fromEntries(
    WIDGET_DEFINITIONS.map((widget) => {
      const requestedSize = sizesInput[widget.id];
      return [
        widget.id,
        requestedSize && ["compact", "medium", "large"].includes(requestedSize)
          ? requestedSize
          : DEFAULT_WIDGET_SIZES[widget.id],
      ];
    }),
  ) as Record<WidgetId, WidgetSize>;
  const calendarInput = value?.calendar as Partial<WidgetCalendarPreferences> | undefined;
  const clockInput = value?.worldClock as Partial<WidgetWorldClockPreferences> | undefined;
  const validClockIds = new Set(WORLD_CLOCKS.map((clock) => clock.id));
  const requestedClockIds = Array.isArray(clockInput?.clockIds)
    ? clockInput.clockIds
    : DEFAULT_WORLD_CLOCK.clockIds;
  const clockIds = [...new Set(requestedClockIds)]
    .filter((id): id is WidgetWorldClockId => validClockIds.has(id as WidgetWorldClockId))
    .slice(0, 8);
  if (clockIds.length === 0) clockIds.push(DEFAULT_WORLD_CLOCK.clockIds[0]!);
  const hotInput = value?.hotSearch as Partial<WidgetHotSearchPreferences> | undefined;
  const allPlatforms = HOT_SEARCH_PLATFORMS.map((platform) => platform.id);
  const requestedPlatforms = Array.isArray(hotInput?.platforms)
    ? isLegacyDefaultHotSearchPlatforms(hotInput.platforms)
      ? DEFAULT_HOT_SEARCH.platforms
      : hotInput.platforms
    : DEFAULT_HOT_SEARCH.platforms;
  const platforms = [...new Set(requestedPlatforms)]
    .filter((platform): platform is WidgetHotSearchPlatform => allPlatforms.includes(platform as WidgetHotSearchPlatform));
  if (platforms.length === 0) platforms.push("github");
  const displayInput = value?.display as Partial<WidgetDisplayOptions> | undefined;
  const normalizedLocation = validLocation ? requestedLocation! : DEFAULT_WEATHER.locationId;
  return {
    enabled: typeof value?.enabled === "boolean"
      ? value.enabled
      : DEFAULT_WIDGET_PREFERENCES.enabled,
    activeIds: activeIds.slice(0, MAX_ACTIVE_WIDGETS),
    sizes,
    weather: {
      ...DEFAULT_WEATHER,
      ...weatherInput,
      locationId: normalizedLocation,
      customLocation: {
        ...DEFAULT_WEATHER.customLocation,
        name: String(weatherInput?.customLocation?.name ?? "").trim().slice(0, 60),
        country: String(weatherInput?.customLocation?.country ?? "").trim().slice(0, 60),
        latitude: finiteCoordinate(weatherInput?.customLocation?.latitude, -90, 90),
        longitude: finiteCoordinate(weatherInput?.customLocation?.longitude, -180, 180),
      },
      pinnedCities: normalizePinnedWeatherCities(weatherInput?.pinnedCities),
      provider: weatherInput?.provider === "custom" ? "custom" : "open-meteo",
      customEndpoint: weatherInput?.customEndpoint?.trim().slice(0, 2048) ?? "",
      units: weatherInput?.units === "imperial" ? "imperial" : "metric",
      forecastDays: [0, 3, 7].includes(weatherInput?.forecastDays ?? -1)
        ? weatherInput!.forecastDays!
        : DEFAULT_WEATHER.forecastDays,
      showDetails: weatherInput?.showDetails ?? DEFAULT_WEATHER.showDetails,
    },
    calendar: {
      ...DEFAULT_CALENDAR,
      ...calendarInput,
      view: ["today", "month", "week", "agenda"].includes(calendarInput?.view ?? "")
        ? calendarInput!.view!
        : DEFAULT_CALENDAR.view,
      weekStartsOn: ["locale", "monday", "sunday"].includes(calendarInput?.weekStartsOn ?? "")
        ? calendarInput!.weekStartsOn!
        : DEFAULT_CALENDAR.weekStartsOn,
      holidayRegion: ["auto", "CN", "US", "JP", "KR", "GB", "none"].includes(calendarInput?.holidayRegion ?? "")
        ? calendarInput!.holidayRegion!
        : DEFAULT_CALENDAR.holidayRegion,
      showWeekNumbers: calendarInput?.showWeekNumbers ?? DEFAULT_CALENDAR.showWeekNumbers,
      taskSort: ["priority-time", "time", "created"].includes(calendarInput?.taskSort ?? "")
        ? calendarInput!.taskSort!
        : DEFAULT_CALENDAR.taskSort,
      showCompleted: calendarInput?.showCompleted ?? DEFAULT_CALENDAR.showCompleted,
      showOverdue: calendarInput?.showOverdue ?? DEFAULT_CALENDAR.showOverdue,
      defaultReminderMinutes: [0, 5, 15, 30, 60].includes(calendarInput?.defaultReminderMinutes ?? -1)
        ? calendarInput!.defaultReminderMinutes!
        : DEFAULT_CALENDAR.defaultReminderMinutes,
      todos: (Array.isArray(calendarInput?.todos) ? calendarInput.todos : [])
        .filter((todo) => todo && typeof todo.id === "string" && typeof todo.title === "string" && /^\d{4}-\d{2}-\d{2}$/.test(todo.date))
        .slice(0, 100)
        .map((todo) => ({
          ...todo,
          title: todo.title.trim().slice(0, 120),
          time: isCalendarTime(todo.time) ? todo.time : "",
          priority: ["low", "medium", "high"].includes(todo.priority)
            ? todo.priority
            : "medium",
          reminderMinutes: [0, 5, 15, 30, 60].includes(todo.reminderMinutes)
            ? todo.reminderMinutes
            : DEFAULT_CALENDAR.defaultReminderMinutes,
          completed: Boolean(todo.completed),
        }))
        .filter((todo) => todo.title.length > 0),
    },
    worldClock: {
      ...DEFAULT_WORLD_CLOCK,
      ...clockInput,
      clockIds,
      style: clockInput?.style === "analog" ? "analog" : "digital",
      hourCycle: ["auto", "12", "24"].includes(clockInput?.hourCycle ?? "")
        ? clockInput!.hourCycle!
        : DEFAULT_WORLD_CLOCK.hourCycle,
      showDate: clockInput?.showDate ?? DEFAULT_WORLD_CLOCK.showDate,
      showRelativeOffset: clockInput?.showRelativeOffset ?? DEFAULT_WORLD_CLOCK.showRelativeOffset,
    },
    currency: {
      ...DEFAULT_CURRENCY,
      ...currencyInput,
      base: currencyBase,
      quotes: currencyQuotes,
      provider: currencyInput?.provider === "custom" ? "custom" : "frankfurter",
      customEndpoint: currencyInput?.customEndpoint?.trim().slice(0, 2048) ?? "",
      defaultAmount: normalizeDefaultCurrencyAmount(currencyInput?.defaultAmount),
    },
    hotSearch: {
      ...DEFAULT_HOT_SEARCH,
      ...hotInput,
      platforms,
      defaultPlatform: platforms.includes(hotInput?.defaultPlatform as WidgetHotSearchPlatform)
        ? hotInput!.defaultPlatform!
        : platforms[0]!,
      itemLimit: [10, 20, 50, "all"].includes(hotInput?.itemLimit ?? "")
        ? hotInput!.itemLimit!
        : DEFAULT_HOT_SEARCH.itemLimit,
      googleTrendsGeo: GOOGLE_TRENDS_REGIONS.some(({ code }) => code === hotInput?.googleTrendsGeo)
        ? hotInput!.googleTrendsGeo!
        : DEFAULT_HOT_SEARCH.googleTrendsGeo,
    },
    display: {
      bookmarkStatsShowCoverage: displayInput?.bookmarkStatsShowCoverage ?? DEFAULT_DISPLAY_OPTIONS.bookmarkStatsShowCoverage,
      aiProgressShowUpdatedAt: displayInput?.aiProgressShowUpdatedAt ?? DEFAULT_DISPLAY_OPTIONS.aiProgressShowUpdatedAt,
      bookmarkHealthShowDetails: displayInput?.bookmarkHealthShowDetails ?? DEFAULT_DISPLAY_OPTIONS.bookmarkHealthShowDetails,
      recentBookmarkLimit: [3, 5, 8].includes(displayInput?.recentBookmarkLimit ?? -1)
        ? displayInput!.recentBookmarkLimit!
        : DEFAULT_DISPLAY_OPTIONS.recentBookmarkLimit,
      tagLimit: [8, 12, 20].includes(displayInput?.tagLimit ?? -1)
        ? displayInput!.tagLimit!
        : DEFAULT_DISPLAY_OPTIONS.tagLimit,
      focusMinutes: [15, 25, 45, 60].includes(displayInput?.focusMinutes ?? -1)
        ? displayInput!.focusMinutes!
        : DEFAULT_DISPLAY_OPTIONS.focusMinutes,
      quickNoteMaxLength: [400, 800, 1600].includes(displayInput?.quickNoteMaxLength ?? -1)
        ? displayInput!.quickNoteMaxLength!
        : DEFAULT_DISPLAY_OPTIONS.quickNoteMaxLength,
      dailyQuoteShowSource: displayInput?.dailyQuoteShowSource ?? DEFAULT_DISPLAY_OPTIONS.dailyQuoteShowSource,
      dailyQuoteCollection: ["auto", "chinese", "global"].includes(displayInput?.dailyQuoteCollection ?? "")
        ? displayInput!.dailyQuoteCollection!
        : DEFAULT_DISPLAY_OPTIONS.dailyQuoteCollection,
    },
    weatherLocationId: normalizedLocation,
    currencyBase,
    currencyQuote: currencyQuotes[0]!,
  };
}

function finiteCoordinate(value: unknown, min: number, max: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : 0;
}

function normalizeDefaultCurrencyAmount(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return DEFAULT_CURRENCY.defaultAmount ?? 100;
  }
  return Math.min(1_000_000_000, value);
}

function normalizePinnedWeatherCities(value: unknown): WidgetWeatherSavedCity[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const cities: WidgetWeatherSavedCity[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as Partial<WidgetWeatherSavedCity>;
    const id = String(candidate.id ?? "").trim().slice(0, 80);
    const label = String(candidate.label ?? "").trim().slice(0, 60);
    if (!id || !label || seen.has(id)) continue;
    seen.add(id);
    cities.push({
      id,
      label,
      labelEn: String(candidate.labelEn ?? label).trim().slice(0, 60) || label,
      country: String(candidate.country ?? "").trim().slice(0, 60),
      countryEn: String(candidate.countryEn ?? candidate.country ?? "").trim().slice(0, 60),
      latitude: finiteCoordinate(candidate.latitude, -90, 90),
      longitude: finiteCoordinate(candidate.longitude, -180, 180),
    });
    if (cities.length >= 5) break;
  }
  return cities;
}

export type WidgetGridSpan = 4 | 6 | 8 | 12;

export function computeBalancedWidgetSizes(
  activeIds: readonly WidgetId[],
): Partial<Record<WidgetId, WidgetSize>> {
  const count = activeIds.length;
  const result: Partial<Record<WidgetId, WidgetSize>> = {};
  activeIds.forEach((id, index) => {
    if (count <= 2) {
      result[id] = "medium";
    } else if (count === 3) {
      result[id] = "compact";
    } else if (count === 4) {
      result[id] = "medium";
    } else if (count === 5) {
      result[id] = index < 2 ? "medium" : "compact";
    } else {
      result[id] = "compact";
    }
  });
  return result;
}

export function resolveWidgetGridSpans(
  activeIds: readonly WidgetId[],
  sizes: Record<WidgetId, WidgetSize>,
): Record<WidgetId, WidgetGridSpan> {
  const spans = {} as Record<WidgetId, WidgetGridSpan>;
  if (
    activeIds.length === 4 &&
    activeIds.every((id) => (sizes[id] ?? "compact") === "compact")
  ) {
    for (const id of activeIds) {
      spans[id] = 6;
    }
    return spans;
  }
  const rows: Array<Array<{ id: WidgetId; span: WidgetGridSpan }>> = [];
  let currentRow: Array<{ id: WidgetId; span: WidgetGridSpan }> = [];
  let currentSum = 0;

  for (let index = 0; index < activeIds.length; index += 1) {
    const id = activeIds[index]!;
    const size = sizes[id] ?? "compact";
    let baseSpan: WidgetGridSpan = size === "large" ? 12 : size === "medium" ? 6 : 4;
    if (size === "large") {
      const nextId = activeIds[index + 1];
      const nextSize = nextId ? sizes[nextId] ?? "compact" : undefined;
      if (currentSum === 4 || (currentSum === 0 && nextSize === "compact")) {
        baseSpan = 8;
      }
    }
    if (currentSum + baseSpan > 12 && currentRow.length > 0) {
      rows.push(currentRow);
      currentRow = [];
      currentSum = 0;
      if (size === "large") {
        const nextId = activeIds[index + 1];
        const nextSize = nextId ? sizes[nextId] ?? "compact" : undefined;
        baseSpan = nextSize === "compact" ? 8 : 12;
      }
    }
    currentRow.push({ id, span: baseSpan });
    currentSum += baseSpan;
  }
  if (currentRow.length > 0) rows.push(currentRow);

  for (const row of rows) {
    const sum = row.reduce((total, item) => total + item.span, 0);
    if (sum < 12) {
      if (row.length === 1) {
        row[0]!.span = 12;
      } else if (row.length === 2) {
        if (row[0]!.span === 4 && row[1]!.span === 4) {
          row[0]!.span = 6;
          row[1]!.span = 6;
        } else if (row[0]!.span === 4 && row[1]!.span === 6) {
          row[1]!.span = 8;
        } else if (row[0]!.span === 6 && row[1]!.span === 4) {
          row[0]!.span = 8;
        }
      }
    }
    for (const item of row) {
      spans[item.id] = item.span;
    }
  }
  return spans;
}

function isCalendarTime(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{2}:\d{2}$/.test(value)) return false;
  const [hour = -1, minute = -1] = value.split(":").map(Number);
  return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
}

export type WidgetVisualSize = "compact" | "medium" | "large";

export function widgetVisualSize(
  count: number,
  index: number,
): WidgetVisualSize {
  if (count <= 2) return "large";
  if ((count === 3 || count === 5) && index === 0) return "large";
  if (count <= 4 || (count === 7 && index === 0)) return "medium";
  return "compact";
}

export function getChineseHoliday(date: Date): string | undefined {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  if (month === 1 && day === 1) return "元旦";
  if (month === 5 && day === 1) return "劳动节";
  if (month === 10 && day >= 1 && day <= 3) return "国庆节";
  if (month === 4 && day === qingmingDay(date.getFullYear())) return "清明节";

  try {
    const parts = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", {
      month: "long",
      day: "numeric",
    }).formatToParts(date);
    const lunarMonth = parts.find((part) => part.type === "month")?.value;
    const lunarDay = parts.find((part) => part.type === "day")?.value;
    if (lunarMonth === "正月" && ["1", "2", "3", "初一", "初二", "初三"].includes(lunarDay ?? "")) {
      return "春节";
    }
    if (lunarMonth === "五月" && ["5", "初五"].includes(lunarDay ?? "")) return "端午节";
    if (lunarMonth === "八月" && ["15", "十五"].includes(lunarDay ?? "")) return "中秋节";
  } catch {
    // The fixed-date holidays above still remain available on older runtimes.
  }
  return undefined;
}

/**
 * A deliberately small set of widely observed dates. This is presentation
 * help, not an authoritative leave/bank-holiday calendar; country-specific
 * substitute days and local holidays require a dedicated provider.
 */
export function getRegionalHoliday(
  date: Date,
  region: Exclude<WidgetHolidayRegion, "auto" | "none">,
): string | undefined {
  if (region === "CN") return getChineseHoliday(date);
  const month = date.getMonth() + 1;
  const day = date.getDate();
  if (month === 1 && day === 1) return "元旦";
  if (region === "US") {
    if (month === 7 && day === 4) return "美国独立日";
    if (month === 11 && date.getDay() === 4 && day >= 22 && day <= 28) return "感恩节";
    if (month === 12 && day === 25) return "圣诞节";
  }
  if (region === "JP") {
    if (month === 2 && day === 11) return "建国纪念日";
    if (month === 5 && day === 3) return "宪法纪念日";
    if (month === 11 && day === 3) return "文化日";
  }
  if (region === "KR") {
    if (month === 3 && day === 1) return "三一节";
    if (month === 8 && day === 15) return "光复节";
    if (month === 10 && day === 3) return "开天节";
  }
  if (region === "GB") {
    if (month === 12 && day === 25) return "圣诞节";
    if (month === 12 && day === 26) return "节礼日";
  }
  return undefined;
}

function qingmingDay(year: number) {
  const shortYear = year % 100;
  return Math.floor(shortYear * 0.2422 + 4.81) - Math.floor((shortYear - 1) / 4);
}
