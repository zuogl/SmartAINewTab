import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { DEFAULT_SETTINGS } from "@/domain/constants";
import { WidgetDashboard } from "@/app/WidgetDashboard";
import { WidgetProductSettings } from "@/app/WidgetProductSettings";
import { WidgetSettings } from "@/app/WidgetSettings";
import { classicQuoteForDate } from "@/domain/classicQuotes";
import { DEFAULT_WIDGET_PREFERENCES } from "@/domain/widgets";
import { buildWorkspaceFromBookmarks } from "@/domain/layout";
import type { BookmarkRecord, WidgetPreferences } from "@/domain/types";
import { I18nProvider } from "@/i18n";

const bookmarks: BookmarkRecord[] = [
  {
    id: "bookmark-1",
    title: "Example",
    url: "https://example.com",
    source: "preview",
    folderPath: [],
    tags: ["示例"],
    aiTags: ["工具"],
    dateAdded: Date.now(),
  },
];

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function WidgetSettingsHarness({ onConfigureWidget }: { onConfigureWidget?(id: WidgetPreferences["activeIds"][number]): void } = {}) {
  const [value, setValue] = useState(DEFAULT_WIDGET_PREFERENCES);
  return <WidgetSettings value={value} onChange={setValue} onConfigureWidget={onConfigureWidget} />;
}

function WidgetProductSettingsHarness({
  id,
  initialValue = DEFAULT_WIDGET_PREFERENCES,
}: {
  id: WidgetPreferences["activeIds"][number];
  initialValue?: WidgetPreferences;
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <WidgetProductSettings
      id={id}
      value={value}
      onChange={setValue}
      bookmarks={bookmarks}
      workspace={buildWorkspaceFromBookmarks(bookmarks)}
    />
  );
}

describe("widget user interface", () => {
  it("shows the full widget library and enforces the six-widget ceiling", () => {
    render(<WidgetSettingsHarness />);
    const library = screen.getByLabelText("全部小部件");
    expect(within(library).getAllByRole("article")).toHaveLength(13);
    expect(screen.getByText("6")).toBeInTheDocument();

    fireEvent.click(within(library).getByRole("button", { name: /^AI 整理进度/ }));
    expect(screen.getByRole("status")).toHaveTextContent("最多展示 6 个");
    expect(screen.getByText("6")).toBeInTheDocument();

    fireEvent.click(within(library).getByRole("button", { name: /^天气预报/ }));
    expect(screen.getByText("5")).toBeInTheDocument();
    fireEvent.click(within(library).getByRole("button", { name: /^AI 整理进度/ }));
    expect(screen.getByText("6")).toBeInTheDocument();
    fireEvent.click(within(library).getByRole("button", { name: /^最近收藏/ }));
    expect(screen.getByRole("status")).toHaveTextContent("最多展示 6 个");
  });

  it("exposes independent configuration for active and inactive widgets", () => {
    const onConfigureWidget = vi.fn();
    render(<WidgetSettingsHarness onConfigureWidget={onConfigureWidget} />);

    fireEvent.click(screen.getByRole("button", { name: "设置 天气预报" }));
    fireEvent.click(screen.getByRole("button", { name: "设置 古籍警句" }));

    expect(onConfigureWidget).toHaveBeenNthCalledWith(1, "weather");
    expect(onConfigureWidget).toHaveBeenNthCalledWith(2, "daily-quote");
    expect(screen.queryByLabelText("天气设置")).not.toBeInTheDocument();
  });

  it("renders the real widget component as a live settings preview", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<WidgetProductSettingsHarness id="weather" />);

    const preview = screen.getByLabelText("天气预报 实时预览");
    const previewCard = preview.querySelector(".widget-preview-card");
    expect(previewCard).toHaveAttribute("data-widget-id", "weather");
    expect(previewCard).toHaveAttribute("data-size", "compact");
    expect(within(preview).getByText("画布预览")).toBeInTheDocument();
    expect(within(preview).getByText("24°C")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("计量单位"), { target: { value: "imperial" } });
    expect(within(preview).getByText("75°F")).toBeInTheDocument();

    const previewSizeControls = within(preview).getByRole("group", { name: "预览尺寸" });
    fireEvent.click(within(previewSizeControls).getByRole("button", { name: "中" }));
    expect(previewCard).toHaveAttribute("data-size", "medium");
    expect(container.querySelectorAll(".widget-live-preview")).toHaveLength(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows grouped China, global, and SEO platforms with a readable independently scrollable settings list", async () => {
    const parentWheel = vi.fn();
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(
      Array.from({ length: 20 }, (_, index) => ({
        id: index + 1,
        title: `DEV live item ${index + 1}`,
        url: `https://dev.to/example/${index + 1}`,
        public_reactions_count: 100 - index,
      })),
    )));
    render(
      <div onWheel={parentWheel}>
        <WidgetProductSettingsHarness
          id="hot-search"
          initialValue={{
            ...DEFAULT_WIDGET_PREFERENCES,
            hotSearch: {
              ...DEFAULT_WIDGET_PREFERENCES.hotSearch,
              itemLimit: 20,
            },
          }}
        />
      </div>,
    );

    const settings = screen.getByLabelText("多平台热搜设置");
    const visiblePlatformChoices = within(settings).getByRole("group", { name: "展示平台" });
    expect(visiblePlatformChoices.querySelectorAll("input[type=checkbox]")).toHaveLength(14);
    expect(within(visiblePlatformChoices).getByRole("group", { name: "国内热点" })).toBeInTheDocument();
    expect(within(visiblePlatformChoices).getByRole("group", { name: "SEO 出海" })).toBeInTheDocument();
    expect(within(visiblePlatformChoices).getByText("微博热搜")).toBeInTheDocument();
    expect(within(visiblePlatformChoices).getByText("Google Trends 搜索趋势")).toBeInTheDocument();
    expect(within(visiblePlatformChoices).getByText("Product Hunt 新品")).toBeInTheDocument();
    expect(within(visiblePlatformChoices).getByText("Stack Overflow 热门")).toBeInTheDocument();
    expect(within(settings).getByText(/微博热搜经开源 RSSHub 公共节点读取/)).toBeInTheDocument();
    const trendsMarket = within(settings).getByRole("combobox", { name: "Google Trends 目标市场" });
    expect(trendsMarket.querySelectorAll("option")).toHaveLength(11);
    fireEvent.change(trendsMarket, { target: { value: "JP" } });
    expect(trendsMarket).toHaveValue("JP");
    const preview = screen.getByLabelText("多平台热搜 实时预览");
    expect(preview).toHaveClass("is-hot-search-reading-preview");
    expect(within(preview).getByText("榜单阅读预览")).toBeInTheDocument();
    fireEvent.change(within(settings).getByRole("combobox", { name: "默认平台" }), { target: { value: "dev-community" } });
    expect(await within(preview).findByText("DEV live item 1")).toBeInTheDocument();
    expect(within(preview).getByRole("button", { name: "DEV", pressed: true })).toBeInTheDocument();
    expect(within(preview).getByRole("group", { name: "热搜平台" }).querySelectorAll("button")).toHaveLength(14);
    const list = within(preview).getByRole("list", { name: "热搜榜单" });
    expect(list.querySelectorAll("li")).toHaveLength(20);
    fireEvent.wheel(list, { deltaY: 120 });
    expect(parentWheel).not.toHaveBeenCalled();
  });

  it("persists size changes from the dashboard control", () => {
    const onPreferencesChange = vi.fn();
    const onManageWidget = vi.fn();
    render(
      <WidgetDashboard
        preferences={{ ...DEFAULT_WIDGET_PREFERENCES, activeIds: ["calendar", "world-clock"] }}
        healthPreferences={DEFAULT_SETTINGS.bookmarkHealth}
        now={new Date(2026, 7, 3, 19, 20, 30)}
        bookmarks={bookmarks}
        workspace={buildWorkspaceFromBookmarks(bookmarks)}
        jobs={[]}
        dailyQuote={classicQuoteForDate(new Date(2026, 7, 3))}
        onOpen={vi.fn()}
        onOpenBookmark={vi.fn()}
        onManage={vi.fn()}
        onManageWidget={onManageWidget}
        onPreferencesChange={onPreferencesChange}
        onOpenHealth={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "切换尺寸 日历与待办" }));
    expect(onPreferencesChange).toHaveBeenCalledWith(expect.objectContaining({
      sizes: expect.objectContaining({ calendar: "medium" }),
    }));
    fireEvent.click(screen.getByRole("button", { name: "设置 日历与待办" }));
    expect(onManageWidget).toHaveBeenCalledWith("calendar");
    expect(screen.getAllByRole("button", { name: /拖拽排序/ })).toHaveLength(2);
  });

  it("adds calendar tasks and renders one analog clock per selected city", () => {
    const onPreferencesChange = vi.fn();
    const preferences: WidgetPreferences = {
      ...DEFAULT_WIDGET_PREFERENCES,
      activeIds: ["calendar", "world-clock"],
      sizes: { ...DEFAULT_WIDGET_PREFERENCES.sizes, calendar: "large", "world-clock": "large" },
      calendar: { ...DEFAULT_WIDGET_PREFERENCES.calendar, view: "month", showCompleted: true },
      worldClock: {
        ...DEFAULT_WIDGET_PREFERENCES.worldClock,
        clockIds: ["tokyo", "london"],
        style: "analog",
      },
    };
    function StatefulDashboard() {
      const [value, setValue] = useState(preferences);
      return (
        <WidgetDashboard
          preferences={value}
          healthPreferences={DEFAULT_SETTINGS.bookmarkHealth}
          now={new Date(2026, 7, 3, 19, 20, 30)}
          bookmarks={bookmarks}
          workspace={buildWorkspaceFromBookmarks(bookmarks)}
          jobs={[]}
          dailyQuote={classicQuoteForDate(new Date(2026, 7, 3))}
          onOpen={vi.fn()}
          onOpenBookmark={vi.fn()}
          onManage={vi.fn()}
          onManageWidget={vi.fn()}
          onPreferencesChange={(next) => {
            onPreferencesChange(next);
            setValue(next);
          }}
          onOpenHealth={vi.fn()}
        />
      );
    }
    const { container } = render(<StatefulDashboard />);

    expect(screen.queryByRole("button", { name: "快速添加" })).not.toBeInTheDocument();
    const selectedDate = screen.getByRole("button", { name: /2026年8月3日/ });
    expect(selectedDate).toHaveAttribute("aria-current", "date");
    fireEvent.doubleClick(selectedDate);
    expect(screen.getByRole("dialog", { name: /添加待办 · 8月3日/ })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("待办内容"), { target: { value: "Review release" } });
    fireEvent.change(screen.getByLabelText("待办时间"), { target: { value: "09:30" } });
    fireEvent.change(screen.getByLabelText("任务优先级"), { target: { value: "high" } });
    fireEvent.change(screen.getByLabelText("提醒时间"), { target: { value: "30" } });
    fireEvent.submit(screen.getByLabelText("待办内容").closest("form")!);
    expect(onPreferencesChange).toHaveBeenCalledWith(expect.objectContaining({
      calendar: expect.objectContaining({
        todos: [expect.objectContaining({
          title: "Review release",
          date: "2026-08-03",
          time: "09:30",
          priority: "high",
          reminderMinutes: 30,
        })],
      }),
    }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const dateWithTask = screen.getByRole("button", { name: /2026年8月3日星期一，1 个待办/ });
    const dateCell = dateWithTask.closest(".calendar-day-cell")!;
    fireEvent.mouseEnter(dateCell);
    let taskPanel = screen.getByRole("dialog", { name: "8月3日 事项" });
    expect(taskPanel).toHaveTextContent("Review release");
    expect(taskPanel).toHaveTextContent("09:30");
    expect(within(taskPanel).getByRole("button", { name: "添加当天事项" })).toBeInTheDocument();
    expect(dateWithTask).toHaveAttribute("aria-controls", taskPanel.id);
    vi.useFakeTimers();
    fireEvent.mouseLeave(dateCell);
    expect(screen.getByRole("dialog", { name: "8月3日 事项" })).toBeInTheDocument();
    fireEvent.mouseEnter(taskPanel);
    act(() => vi.advanceTimersByTime(181));
    expect(screen.getByRole("dialog", { name: "8月3日 事项" })).toBeInTheDocument();
    fireEvent.mouseLeave(taskPanel);
    act(() => vi.advanceTimersByTime(181));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    vi.useRealTimers();
    fireEvent.focus(dateWithTask);
    taskPanel = screen.getByRole("dialog", { name: "8月3日 事项" });

    fireEvent.click(within(taskPanel).getByRole("checkbox", { name: "完成待办 Review release" }));
    taskPanel = screen.getByRole("dialog", { name: "8月3日 事项" });
    expect(within(taskPanel).getByRole("checkbox", { name: "恢复待办 Review release" })).toBeChecked();
    fireEvent.click(within(taskPanel).getByRole("checkbox", { name: "恢复待办 Review release" }));
    expect(within(screen.getByRole("dialog", { name: "8月3日 事项" })).getByRole("checkbox", { name: "完成待办 Review release" })).not.toBeChecked();

    fireEvent.click(within(screen.getByRole("dialog", { name: "8月3日 事项" })).getByRole("button", { name: "编辑待办 Review release" }));
    expect(screen.getByRole("dialog", { name: /编辑待办 · 8月3日/ })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("待办内容"), { target: { value: "Review release updated" } });
    fireEvent.click(screen.getByRole("button", { name: "保存修改" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.mouseEnter(dateCell);
    taskPanel = screen.getByRole("dialog", { name: "8月3日 事项" });
    expect(taskPanel).toHaveTextContent("Review release updated");
    fireEvent.click(within(taskPanel).getByRole("button", { name: "删除待办 Review release updated" }));
    expect(onPreferencesChange).toHaveBeenLastCalledWith(expect.objectContaining({
      calendar: expect.objectContaining({ todos: [] }),
    }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.mouseLeave(dateCell);
    fireEvent.focus(dateWithTask);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.blur(dateWithTask);
    expect(container.querySelectorAll(".analog-clock")).toHaveLength(2);
  });

  it("renders at most six widgets in one first-screen dashboard with count-based size", () => {
    const preferences: WidgetPreferences = {
      ...DEFAULT_WIDGET_PREFERENCES,
      activeIds: [
        "calendar",
        "world-clock",
        "bookmark-stats",
        "ai-progress",
        "recent-bookmarks",
        "tag-overview",
        "focus-timer",
        "daily-quote",
      ],
    };
    const { container } = render(
      <WidgetDashboard
        preferences={preferences}
        healthPreferences={DEFAULT_SETTINGS.bookmarkHealth}
        now={new Date(2026, 7, 3, 19, 20, 30)}
        bookmarks={bookmarks}
        workspace={buildWorkspaceFromBookmarks(bookmarks)}
        jobs={[]}
        dailyQuote={classicQuoteForDate(new Date(2026, 7, 3))}
        onOpen={vi.fn()}
        onOpenBookmark={vi.fn()}
        onManage={vi.fn()}
        onManageWidget={vi.fn()}
        onPreferencesChange={vi.fn()}
        onOpenHealth={vi.fn()}
      />,
    );
    const dashboard = screen.getByLabelText("首屏小部件");
    expect(dashboard).toHaveClass("widget-count-6");
    const widgets = container.querySelectorAll(".home-widget");
    expect(widgets).toHaveLength(6);
    for (const widget of widgets) {
      expect(widget).toHaveAttribute("data-size", "compact");
    }
  });

  it("localizes widget titles and internal status copy in English", () => {
    const preferences: WidgetPreferences = {
      ...DEFAULT_WIDGET_PREFERENCES,
      activeIds: ["calendar", "bookmark-stats", "ai-progress", "focus-timer"],
    };
    render(
      <I18nProvider language="en">
        <WidgetDashboard
          preferences={preferences}
          healthPreferences={DEFAULT_SETTINGS.bookmarkHealth}
          now={new Date(2026, 7, 3, 19, 20, 30)}
          bookmarks={bookmarks}
          workspace={buildWorkspaceFromBookmarks(bookmarks)}
          jobs={[]}
          dailyQuote={classicQuoteForDate(new Date(2026, 7, 3))}
          onOpen={vi.fn()}
          onOpenBookmark={vi.fn()}
          onManage={vi.fn()}
          onManageWidget={vi.fn()}
          onPreferencesChange={vi.fn()}
          onOpenHealth={vi.fn()}
        />
      </I18nProvider>,
    );

    expect(screen.getByLabelText("Active widgets")).toBeInTheDocument();
    expect(screen.getByText("August 2026")).toBeInTheDocument();
    expect(screen.getByText("Double-click a date to add a task")).toBeInTheDocument();
    expect(screen.getByText("All bookmarks")).toBeInTheDocument();
    expect(screen.getByText("Focus on one clear goal")).toBeInTheDocument();
  });

  it("previews complete calendar states and applies calendar-specific settings", () => {
    render(<WidgetProductSettingsHarness
      id="calendar"
      initialValue={{
        ...DEFAULT_WIDGET_PREFERENCES,
        calendar: { ...DEFAULT_WIDGET_PREFERENCES.calendar, view: "today" },
      }}
    />);

    const settings = screen.getByLabelText("日历与待办设置");
    const preview = screen.getByLabelText("日历与待办 实时预览");

    expect(within(settings).getByText("首页体验")).toBeInTheDocument();
    expect(within(settings).getByText("小部件内提醒")).toBeInTheDocument();
    expect(within(preview).getAllByText("产品评审").length).toBeGreaterThan(0);

    fireEvent.change(within(settings).getByLabelText("任务排序"), { target: { value: "time" } });
    expect(within(settings).getByLabelText("任务排序")).toHaveValue("time");

    fireEvent.click(within(preview).getByRole("button", { name: "空状态" }));
    expect(within(preview).getByText("今天还没有计划")).toBeInTheDocument();

    fireEvent.click(within(preview).getByRole("button", { name: "异常" }));
    expect(within(preview).getByText("提醒权限暂不可用")).toBeInTheDocument();
  });

  it("supports bidirectional currency editing, swap, world-clock time shift, weather unit toggle, and balanced 4-widget layout", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("api.open-meteo.com")) {
          return Response.json({
            current: {
              time: "2026-08-03T12:00",
              temperature_2m: 26,
              apparent_temperature: 28,
              relative_humidity_2m: 62,
              weather_code: 1,
              wind_speed_10m: 11,
            },
            daily: {
              time: ["2026-08-03", "2026-08-04", "2026-08-05", "2026-08-06"],
              weather_code: [1, 2, 61, 0],
              temperature_2m_max: [31, 30, 27, 29],
              temperature_2m_min: [23, 22, 21, 22],
              precipitation_probability_max: [15, 25, 70, 10],
            },
          });
        }
        if (url.includes("api.frankfurter.dev")) {
          return Response.json([
            { date: "2026-08-03", base: "CNY", quote: "USD", rate: 0.14 },
            { date: "2026-08-03", base: "CNY", quote: "EUR", rate: 0.12 },
          ]);
        }
        return Response.json({
          data: {
            cards: [{ content: [{ content: [{ word: "测试热搜 1", index: 1 }] }] }],
          },
        });
      }),
    );

    const initialPrefs: WidgetPreferences = {
      ...DEFAULT_WIDGET_PREFERENCES,
      activeIds: ["world-clock", "weather", "hot-search", "currency"],
      currency: {
        ...DEFAULT_WIDGET_PREFERENCES.currency,
        base: "CNY",
        quotes: ["USD", "EUR"],
        defaultAmount: 100,
      },
    };
    const onPreferencesChange = vi.fn();

    function FourWidgetHarness() {
      const [prefs, setPrefs] = useState(initialPrefs);
      return (
        <WidgetDashboard
          preferences={prefs}
          healthPreferences={DEFAULT_SETTINGS.bookmarkHealth}
          now={new Date(2026, 7, 3, 15, 0, 0)}
          bookmarks={bookmarks}
          workspace={buildWorkspaceFromBookmarks(bookmarks)}
          jobs={[]}
          dailyQuote={classicQuoteForDate(new Date(2026, 7, 3))}
          onOpen={vi.fn()}
          onOpenBookmark={vi.fn()}
          onManage={vi.fn()}
          onManageWidget={vi.fn()}
          onPreferencesChange={(next) => {
            onPreferencesChange(next);
            setPrefs(next);
          }}
          onOpenHealth={vi.fn()}
        />
      );
    }

    render(<FourWidgetHarness />);

    // Auto-fit balances 4 widgets to medium x 4
    fireEvent.click(screen.getByRole("button", { name: /均衡排版/ }));
    expect(onPreferencesChange).toHaveBeenCalledWith(
      expect.objectContaining({
        sizes: expect.objectContaining({
          "world-clock": "medium",
          weather: "medium",
          "hot-search": "medium",
          currency: "medium",
        }),
      }),
    );

    // World clock time-shift scrubber
    fireEvent.click(screen.getByRole("button", { name: "时差推演" }));
    fireEvent.click(screen.getByRole("button", { name: "增加 1 小时" }));
    expect(screen.getByRole("button", { name: "回到现在" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "回到现在" }));
    expect(screen.queryByRole("button", { name: "回到现在" })).not.toBeInTheDocument();

    // Weather today high/low and unit toggle
    expect(await screen.findByText("↑31° ↓23°")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "切换温度单位" }));
    expect(onPreferencesChange).toHaveBeenCalledWith(
      expect.objectContaining({
        weather: expect.objectContaining({ units: "imperial" }),
      }),
    );

    // Currency bidirectional editing: typing 14 in USD updates CNY base to 100
    const usdInput = await screen.findByLabelText("USD 换算结果");
    expect(usdInput).toHaveValue("14");
    fireEvent.change(usdInput, { target: { value: "28" } });
    expect(screen.getByLabelText("换算金额")).toHaveValue("200");

    // Currency swap promotes USD to base
    fireEvent.click(screen.getByRole("button", { name: "设为主币种 USD" }));
    expect(screen.getByLabelText("源货币")).toHaveValue("USD");
  });

  it("shows one-click batch host authorization card in Chrome extension mode when hot-search permission is missing", async () => {
    const contains = vi.fn().mockResolvedValue(false);
    const request = vi.fn().mockResolvedValue(true);
    vi.stubGlobal("chrome", {
      runtime: { id: "test-ext-id" },
      permissions: { contains, request },
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          data: { cards: [{ content: [{ content: [{ word: "授权后热搜", index: 1 }] }] }] },
        }),
      ),
    );

    render(
      <WidgetDashboard
        preferences={{
          ...DEFAULT_WIDGET_PREFERENCES,
          activeIds: ["hot-search", "world-clock"],
          hotSearch: {
            ...DEFAULT_WIDGET_PREFERENCES.hotSearch,
            platforms: ["baidu", "github"],
            defaultPlatform: "baidu",
          },
        }}
        healthPreferences={DEFAULT_SETTINGS.bookmarkHealth}
        now={new Date(2026, 7, 3, 15, 0, 0)}
        bookmarks={bookmarks}
        workspace={buildWorkspaceFromBookmarks(bookmarks)}
        jobs={[]}
        dailyQuote={classicQuoteForDate(new Date(2026, 7, 3))}
        onOpen={vi.fn()}
        onOpenBookmark={vi.fn()}
        onManage={vi.fn()}
        onManageWidget={vi.fn()}
        onPreferencesChange={vi.fn()}
        onOpenHealth={vi.fn()}
      />,
    );

    const allowAllButton = await screen.findByRole("button", { name: "一键授权全部已启用榜单" });
    fireEvent.click(allowAllButton);
    expect(request).toHaveBeenCalledWith({
      origins: ["https://top.baidu.com/*", "https://api.github.com/*"],
    });
  });
});
