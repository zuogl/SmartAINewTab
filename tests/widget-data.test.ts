import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  allHotSearchServiceUrls,
  convertWithRateMatrix,
  hotSearchServiceUrls,
  loadCurrencyRate,
  loadCurrencyRates,
  loadHotSearchFeed,
  loadWeatherForecast,
  peekCachedHotSearchFeed,
  searchWeatherLocations,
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

  it("loads Product Hunt, Stack Overflow, DEV and Lobsters public feeds", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.hostname === "www.producthunt.com") {
        return new Response(`<?xml version="1.0" encoding="UTF-8"?>
          <feed xmlns="http://www.w3.org/2005/Atom">
            <entry>
              <id>tag:producthunt.com,2005:Post/1</id>
              <title>Readable product</title>
              <link rel="alternate" href="https://www.producthunt.com/products/readable-product" />
            </entry>
          </feed>`, { headers: { "Content-Type": "application/atom+xml" } });
      }
      if (url.hostname === "api.stackexchange.com") {
        return Response.json({
          items: [{ question_id: 7, title: "React &amp; TypeScript", link: "https://stackoverflow.com/q/7", score: 12 }],
        });
      }
      if (url.hostname === "dev.to") {
        return Response.json([{ id: 8, title: "DEV article", url: "https://dev.to/example/article", public_reactions_count: 321 }]);
      }
      if (url.hostname === "lobste.rs") {
        return Response.json([{ short_id: "abc123", title: "Lobsters story", short_id_url: "https://lobste.rs/s/abc123", score: 42 }]);
      }
      return new Response("missing", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    expect((await loadHotSearchFeed("product-hunt", true)).items[0]).toMatchObject({
      title: "Readable product",
      url: "https://www.producthunt.com/products/readable-product",
    });
    expect((await loadHotSearchFeed("stack-overflow", true)).items[0]).toMatchObject({
      title: "React & TypeScript",
      metric: "12 votes",
    });
    expect((await loadHotSearchFeed("dev-community", true)).items[0]?.metric).toBe("♥ 321");
    expect((await loadHotSearchFeed("lobsters", true)).items[0]?.metric).toBe("42 pts");
    expect(hotSearchServiceUrls("product-hunt")).toEqual(["https://www.producthunt.com"]);
  });

  it("loads Weibo, Zhihu, Google Trends, and SEO industry feeds", async () => {
    const requestedUrls: string[] = [];
    const rss = (title: string, link: string, extra = "") => new Response(`<?xml version="1.0"?>
      <rss xmlns:ht="https://trends.google.com/trending/rss" version="2.0"><channel><item>
        <title>${title}</title><link>${link}</link><guid>${link}</guid>${extra}
      </item></channel></rss>`, { headers: { "Content-Type": "application/rss+xml" } });
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      requestedUrls.push(url);
      const hostname = new URL(url).hostname;
      if (hostname === "rsshub.yfi.moe") return rss("微博热点", "https://m.weibo.cn/search?q=hot");
      if (hostname === "www.zhihu.com") {
        return Response.json({ hot_search_queries: [{ query_id: "q1", query: "知乎热点", hot_show: "442 万" }] });
      }
      if (hostname === "trends.google.com") {
        return rss("search demand", "https://trends.google.com/trending", "<ht:approx_traffic>200K+</ht:approx_traffic>");
      }
      if (["searchengineland.com", "www.searchenginejournal.com", "moz.com"].includes(hostname)) {
        return rss(`${hostname} article`, `https://${hostname}/article`, "<pubDate>Wed, 26 Aug 2026 15:43:49 +0000</pubDate>");
      }
      return new Response("missing", { status: 404 });
    }));

    expect((await loadHotSearchFeed("weibo", true)).items[0]?.title).toBe("微博热点");
    expect((await loadHotSearchFeed("zhihu", true)).items[0]).toMatchObject({ title: "知乎热点", metric: "442 万" });
    expect((await loadHotSearchFeed("google-trends", true, 10, { googleTrendsGeo: "GB" })).items[0]?.metric).toBe("200K+");
    expect(requestedUrls.some((url) => url.includes("geo=GB"))).toBe(true);
    expect((await loadHotSearchFeed("search-engine-land", true)).items[0]?.metric).toBe("08-26");
    expect((await loadHotSearchFeed("search-engine-journal", true)).items[0]?.title).toContain("searchenginejournal");
    expect((await loadHotSearchFeed("moz", true)).items[0]?.title).toContain("moz.com");
    expect(hotSearchServiceUrls("weibo")).toEqual(["https://rsshub.yfi.moe"]);
  });

  it("supports weather geocoding search, hourly data, hot-search cache peek, batch URLs, and bidirectional currency matrix", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("geocoding-api.open-meteo.com")) {
          return Response.json({
            results: [
              { id: 1808926, name: "Hangzhou", admin1: "Zhejiang", country: "China", latitude: 30.2936, longitude: 120.1614 },
            ],
          });
        }
        return Response.json({
          current: {
            time: "2026-08-03T12:00",
            temperature_2m: 26,
            apparent_temperature: 28,
            relative_humidity_2m: 60,
            weather_code: 1,
            wind_speed_10m: 9,
          },
          hourly: {
            time: ["2026-08-03T12:00", "2026-08-03T15:00"],
            temperature_2m: [26, 28],
            precipitation_probability: [10, 35],
            weather_code: [1, 61],
          },
          daily: {
            time: ["2026-08-03", "2026-08-04"],
            weather_code: [1, 2],
            temperature_2m_max: [30, 29],
            temperature_2m_min: [22, 21],
            precipitation_probability_max: [20, 40],
          },
        });
      }),
    );

    const cities = await searchWeatherLocations("Hangzhou", "zh-CN");
    expect(cities[0]).toMatchObject({ name: "Hangzhou", country: "China", latitude: 30.2936 });

    const forecast = await loadWeatherForecast(30.2936, 120.1614, true);
    expect(forecast.hours).toHaveLength(2);
    expect(forecast.hours?.[1]).toMatchObject({ temperature: 28, precipitationProbability: 35 });

    const rates = [
      { base: "CNY" as const, quote: "USD" as const, rate: 0.14, date: "2026-08-03" },
      { base: "CNY" as const, quote: "JPY" as const, rate: 21, date: "2026-08-03" },
    ];
    expect(convertWithRateMatrix(14, "USD", "CNY", "CNY", rates)).toBeCloseTo(100, 4);
    expect(convertWithRateMatrix(14, "USD", "JPY", "CNY", rates)).toBeCloseTo(2100, 4);

    expect(allHotSearchServiceUrls(["baidu", "github", "baidu"])).toEqual([
      "https://top.baidu.com",
      "https://api.github.com",
    ]);
    expect(peekCachedHotSearchFeed("baidu", 10)).toBeUndefined();
  });
});
