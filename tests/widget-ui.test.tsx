import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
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
  it("shows the full widget library and enforces the eight-widget ceiling", () => {
    render(<WidgetSettingsHarness />);
    const library = screen.getByLabelText("全部小部件");
    expect(within(library).getAllByRole("article")).toHaveLength(13);
    expect(screen.getByText("6")).toBeInTheDocument();

    fireEvent.click(within(library).getByRole("button", { name: /^AI 整理进度/ }));
    fireEvent.click(within(library).getByRole("button", { name: /^最近收藏/ }));
    expect(screen.getByText("8")).toBeInTheDocument();

    fireEvent.click(within(library).getByRole("button", { name: /^标签雷达/ }));
    expect(screen.getByRole("status")).toHaveTextContent("最多展示 8 个");
    expect(screen.getByText("8")).toBeInTheDocument();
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
      calendar: { ...DEFAULT_WIDGET_PREFERENCES.calendar, view: "month" },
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
    expect(screen.getByRole("button", { name: /2026年8月3日星期一，1 个待办/ })).toBeInTheDocument();
    expect(container.querySelectorAll(".analog-clock")).toHaveLength(2);
  });

  it("renders at most eight widgets in one first-screen dashboard with count-based size", () => {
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
    expect(dashboard).toHaveClass("widget-count-8");
    const widgets = container.querySelectorAll(".home-widget");
    expect(widgets).toHaveLength(8);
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
});
