import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  loadCurrencyRate,
  loadCurrencyRates,
  loadHotSearchFeed,
  loadWeatherForecast,
} from "@/services/widgetData";

describe("widget remote data adapters", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("normalizes Open-Meteo forecast data", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({
      current: {
        time: "2026-08-03T19:00",
        temperature_2m: 28.4,
        apparent_temperature: 30.1,
        relative_humidity_2m: 67,
        weather_code: 2,
        wind_speed_10m: 12,
      },
      daily: {
        time: ["2026-08-03", "2026-08-04"],
        weather_code: [2, 61],
        temperature_2m_max: [31, 29],
        temperature_2m_min: [24, 23],
        precipitation_probability_max: [10, 80],
      },
    })));

    const result = await loadWeatherForecast(31.23, 121.47, true);
    expect(result.temperature).toBe(28.4);
    expect(result.days[1]).toMatchObject({ code: 61, high: 29, low: 23 });
    expect(result.temperatureUnit).toBe("°C");
  });

  it("supports normalized custom weather endpoints and imperial units", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL) => Response.json({
      temperature: 77,
      apparentTemperature: 79,
      humidity: 50,
      windSpeed: 12,
      code: 1,
      updatedAt: "2026-08-20T10:00:00Z",
      days: [{ date: "2026-08-20", code: 1, high: 80, low: 68, precipitationProbability: 5 }],
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await loadWeatherForecast(40.7, -74, true, {
      provider: "custom",
      customEndpoint: "https://weather.example.com/forecast",
      units: "imperial",
      forecastDays: 7,
    });

    expect(result).toMatchObject({ temperature: 77, temperatureUnit: "°F", windSpeedUnit: "mph" });
    const requestedUrl = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(requestedUrl.searchParams.get("latitude")).toBe("40.7");
    expect(requestedUrl.searchParams.get("forecast_days")).toBe("8");
    expect(requestedUrl.searchParams.get("temperature_unit")).toBe("fahrenheit");
  });

  it("normalizes exchange rates without inventing a value", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({
      date: "2026-08-03",
      base: "CNY",
      quote: "USD",
      rate: 0.1394,
    })));
    await expect(loadCurrencyRate("CNY", "USD", true)).resolves.toEqual({
      base: "CNY",
      quote: "USD",
      rate: 0.1394,
      date: "2026-08-03",
    });
  });

  it("converts one base amount against several custom-provider quotes", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL) =>
      Response.json({ date: "2026-08-20", rates: { EUR: 0.85, JPY: 145 } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(loadCurrencyRates("USD", ["EUR", "JPY"], true, {
      provider: "custom",
      customEndpoint: "https://rates.example.com/latest",
    })).resolves.toEqual([
      { base: "USD", quote: "EUR", rate: 0.85, date: "2026-08-20" },
      { base: "USD", quote: "JPY", rate: 145, date: "2026-08-20" },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(new URL(String(fetchMock.mock.calls[0]?.[0])).searchParams.get("symbols")).toBe("EUR,JPY");
  });

  it("returns at least a top ten instead of truncating every feed to eight", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({
      data: {
        cards: [{
          content: [{ content: Array.from({ length: 15 }, (_, index) => ({ word: `热点 ${index + 1}`, index: index + 1 })) }],
        }],
      },
    })));

    expect((await loadHotSearchFeed("baidu", true)).items).toHaveLength(10);
    expect((await loadHotSearchFeed("baidu", true, 20)).items).toHaveLength(15);
  });

  it("parses public Baidu and Bilibili lists and surfaces remote failures", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const hostname = new URL(String(input)).hostname;
      if (hostname === "top.baidu.com") {
        return Response.json({
          data: { cards: [{ content: [{ content: [{ word: "测试热点", index: 1 }] }] }] },
        });
      }
      if (hostname === "s.search.bilibili.com") {
        return Response.json({
          list: [{ hot_id: 7, show_name: "B站热点", heat_score: 12345 }],
        });
      }
      return new Response("unavailable", { status: 503 });
    });
    vi.stubGlobal("fetch", fetchMock);

    expect((await loadHotSearchFeed("baidu", true)).items[0]?.title).toBe("测试热点");
    expect((await loadHotSearchFeed("bilibili", true)).items[0]?.url).toContain("search.bilibili.com");
    await expect(loadHotSearchFeed("github", true)).rejects.toThrow("503");
  });
});
