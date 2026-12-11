import { describe, expect, it } from "vitest";
import {
  computeBalancedWidgetSizes,
  DEFAULT_ACTIVE_WIDGET_IDS,
  DEFAULT_WIDGET_PREFERENCES,
  getChineseHoliday,
  getRegionalHoliday,
  MAX_ACTIVE_WIDGETS,
  MIN_ACTIVE_WIDGETS,
  normalizeWidgetPreferences,
  resolveWidgetGridSpans,
  WIDGET_DEFINITIONS,
  widgetVisualSize,
} from "@/domain/widgets";

describe("widget configuration domain", () => {
  it("offers thirteen distinct presets and defaults to six first-screen widgets", () => {
    expect(WIDGET_DEFINITIONS).toHaveLength(13);
    expect(new Set(WIDGET_DEFINITIONS.map((widget) => widget.id)).size).toBe(13);
    expect(DEFAULT_ACTIVE_WIDGET_IDS).toHaveLength(6);
    expect(DEFAULT_ACTIVE_WIDGET_IDS).toEqual(
      expect.arrayContaining([
        "currency",
        "world-clock",
        "calendar",
        "weather",
        "hot-search",
      ]),
    );
    expect(DEFAULT_WIDGET_PREFERENCES.enabled).toBe(true);
    expect(DEFAULT_WIDGET_PREFERENCES.currency.quotes).toEqual(["USD", "EUR", "JPY"]);
    expect(DEFAULT_WIDGET_PREFERENCES.hotSearch.itemLimit).toBe(10);
    expect(DEFAULT_WIDGET_PREFERENCES.hotSearch.platforms).toHaveLength(14);
    expect(DEFAULT_WIDGET_PREFERENCES.hotSearch.platforms).toEqual(
      expect.arrayContaining(["weibo", "zhihu", "google-trends", "search-engine-land", "search-engine-journal", "moz"]),
    );
    expect(DEFAULT_WIDGET_PREFERENCES.hotSearch.googleTrendsGeo).toBe("US");
    expect(DEFAULT_WIDGET_PREFERENCES.worldClock.clockIds).toHaveLength(4);
    expect(DEFAULT_WIDGET_PREFERENCES.calendar.view).toBe("month");
    expect(DEFAULT_WIDGET_PREFERENCES.calendar.defaultReminderMinutes).toBe(15);
  });

  it("normalizes malformed preferences into the two-to-six invariant", () => {
    const tooFew = normalizeWidgetPreferences({ activeIds: ["weather"] });
    expect(tooFew.activeIds.length).toBeGreaterThanOrEqual(MIN_ACTIVE_WIDGETS);

    const tooMany = normalizeWidgetPreferences({
      activeIds: WIDGET_DEFINITIONS.map((widget) => widget.id),
    });
    expect(tooMany.activeIds).toHaveLength(MAX_ACTIVE_WIDGETS);

    const invalid = normalizeWidgetPreferences({
      activeIds: ["not-a-widget" as never, "weather", "weather"],
      weatherLocationId: "unknown" as never,
      currencyBase: "USD",
      currencyQuote: "USD",
    });
    expect(invalid.activeIds[0]).toBe("weather");
    expect(new Set(invalid.activeIds).size).toBe(invalid.activeIds.length);
    expect(invalid.weatherLocationId).toBe("shanghai");
    expect(invalid.currencyBase).not.toBe(invalid.currencyQuote);
  });

  it("migrates legacy values and bounds every independent widget setting", () => {
    const normalized = normalizeWidgetPreferences({
      weatherLocationId: "tokyo",
      currencyBase: "EUR",
      currencyQuote: "GBP",
      sizes: { weather: "large", calendar: "invalid" as never } as never,
      weather: {
        locationId: "custom",
        customLocation: { name: "Somewhere", country: "Earth", latitude: 130, longitude: -240 },
        provider: "custom",
        customEndpoint: " https://weather.example.com/ ",
        units: "imperial",
        forecastDays: 7,
        showDetails: false,
      },
      worldClock: {
        clockIds: ["tokyo", "tokyo", "unknown" as never],
        style: "analog",
        hourCycle: "12",
        showDate: false,
      },
      currency: {
        base: "USD",
        quotes: ["USD", "EUR", "EUR", "JPY"],
        provider: "custom",
        customEndpoint: " https://rates.example.com ",
      },
      hotSearch: {
        platforms: ["github"],
        defaultPlatform: "baidu",
        itemLimit: 50,
        googleTrendsGeo: "US",
      },
      calendar: {
        ...DEFAULT_WIDGET_PREFERENCES.calendar,
        todos: [{ id: "legacy", title: "Legacy task", date: "2026-08-20", completed: false }],
      } as never,
    });

    expect(normalized.sizes.weather).toBe("large");
    expect(normalized.sizes.calendar).toBe("compact");
    expect(normalized.weather.customLocation).toMatchObject({ latitude: 90, longitude: -180 });
    expect(normalized.weather.customEndpoint).toBe("https://weather.example.com/");
    expect(normalized.worldClock.clockIds).toEqual(["tokyo"]);
    expect(normalized.currency.quotes).toEqual(["EUR", "JPY"]);
    expect(normalized.currencyQuote).toBe("EUR");
    expect(normalized.hotSearch.defaultPlatform).toBe("github");
    expect(normalized.calendar.todos[0]).toMatchObject({
      time: "",
      priority: "medium",
      reminderMinutes: 15,
    });
  });

  it("adds new China and SEO sources to untouched legacy defaults without changing custom selections", () => {
    const upgraded = normalizeWidgetPreferences({
      hotSearch: {
        ...DEFAULT_WIDGET_PREFERENCES.hotSearch,
        platforms: ["baidu", "bilibili", "github", "hacker-news"],
        googleTrendsGeo: "invalid" as never,
      },
    });
    expect(upgraded.hotSearch.platforms).toHaveLength(14);
    expect(upgraded.hotSearch.platforms).toEqual(expect.arrayContaining(["weibo", "zhihu", "google-trends", "moz"]));
    expect(upgraded.hotSearch.googleTrendsGeo).toBe("US");

    const customized = normalizeWidgetPreferences({
      hotSearch: {
        ...DEFAULT_WIDGET_PREFERENCES.hotSearch,
        platforms: ["weibo", "google-trends"],
        defaultPlatform: "google-trends",
        googleTrendsGeo: "GB",
      },
    });
    expect(customized.hotSearch.platforms).toEqual(["weibo", "google-trends"]);
    expect(customized.hotSearch.defaultPlatform).toBe("google-trends");
    expect(customized.hotSearch.googleTrendsGeo).toBe("GB");
  });

  it("assigns different visual density for the same widget as first-screen count changes", () => {
    expect(widgetVisualSize(2, 0)).toBe("large");
    expect(widgetVisualSize(3, 0)).toBe("large");
    expect(widgetVisualSize(3, 1)).toBe("medium");
    expect(widgetVisualSize(5, 0)).toBe("large");
    expect(widgetVisualSize(5, 1)).toBe("compact");
    expect(widgetVisualSize(6, 0)).toBe("compact");
    expect(widgetVisualSize(7, 0)).toBe("medium");
    expect(widgetVisualSize(8, 7)).toBe("compact");
  });

  it("marks fixed Chinese holidays and weekends remain a presentation concern", () => {
    expect(getChineseHoliday(new Date(2026, 0, 1))).toBe("元旦");
    expect(getChineseHoliday(new Date(2026, 4, 1))).toBe("劳动节");
    expect(getChineseHoliday(new Date(2026, 9, 2))).toBe("国庆节");
    expect(getChineseHoliday(new Date(2026, 7, 3))).toBeUndefined();
    expect(getRegionalHoliday(new Date(2026, 6, 4), "US")).toBe("美国独立日");
    expect(getRegionalHoliday(new Date(2026, 10, 26), "US")).toBe("感恩节");
    expect(getRegionalHoliday(new Date(2026, 1, 11), "JP")).toBe("建国纪念日");
  });

  it("balances 4-widget and mixed-size Bento grids with zero row gaps", () => {
    const fourBalanced = computeBalancedWidgetSizes([
      "world-clock",
      "weather",
      "hot-search",
      "currency",
    ]);
    expect(fourBalanced).toEqual({
      "world-clock": "medium",
      weather: "medium",
      "hot-search": "medium",
      currency: "medium",
    });

    const mixedSpans = resolveWidgetGridSpans(
      ["calendar", "world-clock", "weather", "currency"],
      {
        ...DEFAULT_WIDGET_PREFERENCES.sizes,
        calendar: "compact",
        "world-clock": "medium",
        weather: "compact",
        currency: "compact",
      },
    );
    // Row 1 (4 + 6 = 10) expands to 4 + 8 = 12; Row 2 (4 + 4 = 8) expands to 6 + 6 = 12.
    expect(mixedSpans.calendar + mixedSpans["world-clock"]).toBe(12);
    expect(mixedSpans.weather + mixedSpans.currency).toBe(12);

    const normalizedExtras = normalizeWidgetPreferences({
      weather: {
        ...DEFAULT_WIDGET_PREFERENCES.weather,
        locationId: "hangzhou",
        pinnedCities: [
          {
            id: "hangzhou",
            label: "杭州",
            labelEn: "Hangzhou",
            country: "中国",
            countryEn: "China",
            latitude: 30.2741,
            longitude: 120.1551,
          },
        ],
      },
      worldClock: {
        ...DEFAULT_WIDGET_PREFERENCES.worldClock,
        clockIds: ["shanghai", "san-francisco", "utc"],
        showRelativeOffset: true,
      },
      currency: {
        ...DEFAULT_WIDGET_PREFERENCES.currency,
        defaultAmount: 29.99,
      },
    });
    expect(normalizedExtras.weather.locationId).toBe("hangzhou");
    expect(normalizedExtras.weather.pinnedCities).toHaveLength(1);
    expect(normalizedExtras.worldClock.clockIds).toEqual(["shanghai", "san-francisco", "utc"]);
    expect(normalizedExtras.currency.defaultAmount).toBe(29.99);
  });
});
