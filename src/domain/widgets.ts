import type {
  WidgetCalendarPreferences,
  WidgetCurrencyCode,
  WidgetCurrencyPreferences,
  WidgetDisplayOptions,
  WidgetHolidayRegion,
  WidgetHotSearchPlatform,
  WidgetHotSearchPreferences,
  WidgetId,
  WidgetPreferences,
  WidgetSize,
  WidgetWeatherPreferences,
  WidgetWeatherLocationId,
  WidgetWorldClockId,
  WidgetWorldClockPreferences,
} from "./types";

export const MIN_ACTIVE_WIDGETS = 2;
export const MAX_ACTIVE_WIDGETS = 8;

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
    description: "百度、B站、GitHub 与 Hacker News",
    descriptionEn: "Baidu, Bilibili, GitHub, and Hacker News",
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
  { id: "hong-kong", label: "香港", labelEn: "Hong Kong", country: "中国", countryEn: "China", latitude: 22.3193, longitude: 114.1694 },
  { id: "singapore", label: "新加坡", labelEn: "Singapore", country: "新加坡", countryEn: "Singapore", latitude: 1.3521, longitude: 103.8198 },
  { id: "tokyo", label: "东京", labelEn: "Tokyo", country: "日本", countryEn: "Japan", latitude: 35.6762, longitude: 139.6503 },
  { id: "seoul", label: "首尔", labelEn: "Seoul", country: "韩国", countryEn: "South Korea", latitude: 37.5665, longitude: 126.978 },
  { id: "delhi", label: "德里", labelEn: "Delhi", country: "印度", countryEn: "India", latitude: 28.6139, longitude: 77.209 },
  { id: "dubai", label: "迪拜", labelEn: "Dubai", country: "阿联酋", countryEn: "United Arab Emirates", latitude: 25.2048, longitude: 55.2708 },
  { id: "london", label: "伦敦", labelEn: "London", country: "英国", countryEn: "United Kingdom", latitude: 51.5072, longitude: -0.1276 },
  { id: "paris", label: "巴黎", labelEn: "Paris", country: "法国", countryEn: "France", latitude: 48.8566, longitude: 2.3522 },
  { id: "berlin", label: "柏林", labelEn: "Berlin", country: "德国", countryEn: "Germany", latitude: 52.52, longitude: 13.405 },
  { id: "moscow", label: "莫斯科", labelEn: "Moscow", country: "俄罗斯", countryEn: "Russia", latitude: 55.7558, longitude: 37.6173 },
  { id: "cairo", label: "开罗", labelEn: "Cairo", country: "埃及", countryEn: "Egypt", latitude: 30.0444, longitude: 31.2357 },
  { id: "johannesburg", label: "约翰内斯堡", labelEn: "Johannesburg", country: "南非", countryEn: "South Africa", latitude: -26.2041, longitude: 28.0473 },
  { id: "new-york", label: "纽约", labelEn: "New York", country: "美国", countryEn: "United States", latitude: 40.7128, longitude: -74.006 },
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
  { id: "tokyo", city: "东京", cityEn: "Tokyo", zone: "Asia/Tokyo", flag: "JP" },
  { id: "seoul", city: "首尔", cityEn: "Seoul", zone: "Asia/Seoul", flag: "KR" },
  { id: "singapore", city: "新加坡", cityEn: "Singapore", zone: "Asia/Singapore", flag: "SG" },
  { id: "delhi", city: "德里", cityEn: "Delhi", zone: "Asia/Kolkata", flag: "IN" },
  { id: "dubai", city: "迪拜", cityEn: "Dubai", zone: "Asia/Dubai", flag: "AE" },
  { id: "london", city: "伦敦", cityEn: "London", zone: "Europe/London", flag: "GB" },
  { id: "paris", city: "巴黎", cityEn: "Paris", zone: "Europe/Paris", flag: "FR" },
  { id: "berlin", city: "柏林", cityEn: "Berlin", zone: "Europe/Berlin", flag: "DE" },
  { id: "moscow", city: "莫斯科", cityEn: "Moscow", zone: "Europe/Moscow", flag: "RU" },
  { id: "cairo", city: "开罗", cityEn: "Cairo", zone: "Africa/Cairo", flag: "EG" },
  { id: "johannesburg", city: "约翰内斯堡", cityEn: "Johannesburg", zone: "Africa/Johannesburg", flag: "ZA" },
  { id: "new-york", city: "纽约", cityEn: "New York", zone: "America/New_York", flag: "US" },
  { id: "los-angeles", city: "洛杉矶", cityEn: "Los Angeles", zone: "America/Los_Angeles", flag: "US" },
  { id: "toronto", city: "多伦多", cityEn: "Toronto", zone: "America/Toronto", flag: "CA" },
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
};

const DEFAULT_CURRENCY: WidgetCurrencyPreferences = {
  base: "CNY",
  quotes: ["USD", "EUR", "JPY"],
  provider: "frankfurter",
  customEndpoint: "",
};

const DEFAULT_HOT_SEARCH: WidgetHotSearchPreferences = {
  platforms: ["baidu", "bilibili", "github", "hacker-news"],
  defaultPlatform: "baidu",
  itemLimit: 10,
};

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
  const allPlatforms: WidgetHotSearchPlatform[] = ["baidu", "bilibili", "github", "hacker-news"];
  const requestedPlatforms = Array.isArray(hotInput?.platforms)
    ? hotInput.platforms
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
    },
    currency: {
      ...DEFAULT_CURRENCY,
      ...currencyInput,
      base: currencyBase,
      quotes: currencyQuotes,
      provider: currencyInput?.provider === "custom" ? "custom" : "frankfurter",
      customEndpoint: currencyInput?.customEndpoint?.trim().slice(0, 2048) ?? "",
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
