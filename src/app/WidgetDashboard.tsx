import {
  ArrowClockwise,
  ArrowsOut,
  Bell,
  CalendarCheck,
  CaretLeft,
  CaretRight,
  Check,
  DotsSixVertical,
  GearSix,
  Pause,
  Play,
  Stop,
  Trash,
  WarningCircle,
  WifiSlash,
} from "@phosphor-icons/react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { classicQuoteForDate, globalQuoteForDate, type ClassicQuote } from "@/domain/classicQuotes";
import { UNCATEGORIZED_CATEGORY_ID } from "@/domain/layout";
import type {
  AiJob,
  BookmarkHealthPreferences,
  BookmarkHealthRecord,
  BookmarkRecord,
  WidgetCurrencyCode,
  WidgetId,
  WidgetPreferences,
  WidgetSize,
  WidgetTodo,
  WidgetTodoPriority,
  WidgetTodoReminderMinutes,
  WorkspaceLayout,
} from "@/domain/types";
import {
  detectDuplicateGroups,
  summarizeBookmarkHealth,
} from "@/domain/bookmarkHealth";
import { loadBookmarkHealthRecords } from "@/services/bookmarkHealth";
import {
  getRegionalHoliday,
  WEATHER_LOCATIONS,
  WIDGET_CURRENCIES,
  WIDGET_DEFINITIONS,
  WORLD_CLOCKS,
} from "@/domain/widgets";
import {
  CURRENCY_SERVICE_URL,
  hotSearchServiceUrls,
  loadCurrencyRates,
  loadHotSearchFeed,
  loadWeatherForecast,
  WEATHER_SERVICE_URL,
  type CurrencyRate,
  type HotSearchFeed,
  type HotSearchPlatform,
  type WeatherForecast,
} from "@/services/widgetData";
import { requestHostPermissions } from "@/services/hostPermissions";
import { WidgetIcon } from "./WidgetIcon";
import { useI18n, type AppLocale } from "@/i18n";
import { Modal } from "./Modal";

const QUICK_NOTE_KEY = "smartNewTab.widget.quickNote.v1";

interface WidgetDashboardProps {
  preferences: WidgetPreferences;
  healthPreferences: BookmarkHealthPreferences;
  now: Date;
  bookmarks: BookmarkRecord[];
  workspace: WorkspaceLayout;
  jobs: AiJob[];
  dailyQuote: ClassicQuote;
  onOpen(url: string): void;
  onOpenBookmark(url: string): void;
  onManage(): void;
  onManageWidget(id: WidgetId): void;
  onPreferencesChange(next: WidgetPreferences): void;
  onOpenHealth(): void;
}

export type WidgetPreviewScenario = "normal" | "empty" | "offline" | "error";

interface WidgetPreviewProps {
  id: WidgetId;
  preferences: WidgetPreferences;
  healthPreferences: BookmarkHealthPreferences;
  now: Date;
  bookmarks: BookmarkRecord[];
  workspace: WorkspaceLayout;
  jobs: AiJob[];
  onPreferencesChange(next: WidgetPreferences): void;
  scenario: WidgetPreviewScenario;
  onScenarioChange(next: WidgetPreviewScenario): void;
  onSizeChange(next: WidgetSize): void;
}

export function WidgetDashboard({
  preferences,
  healthPreferences,
  now,
  bookmarks,
  workspace,
  jobs,
  dailyQuote,
  onOpen,
  onOpenBookmark,
  onManage,
  onManageWidget,
  onPreferencesChange,
  onOpenHealth,
}: WidgetDashboardProps) {
  const { t, localize } = useI18n();
  const activeIds = preferences.activeIds.slice(0, 8);
  const definitions = new Map(WIDGET_DEFINITIONS.map((widget) => [widget.id, widget]));
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = activeIds.indexOf(active.id as WidgetId);
    const to = activeIds.indexOf(over.id as WidgetId);
    if (from < 0 || to < 0) return;
    onPreferencesChange({ ...preferences, activeIds: arrayMove(activeIds, from, to) });
  }
  function cycleSize(id: WidgetId) {
    const order: WidgetSize[] = ["compact", "medium", "large"];
    const current = preferences.sizes[id];
    const next = order[(order.indexOf(current) + 1) % order.length]!;
    onPreferencesChange({
      ...preferences,
      sizes: { ...preferences.sizes, [id]: next },
    });
  }
  return (
    <section
      className={`widget-dashboard widget-count-${activeIds.length}`}
      aria-label={t("首屏小部件")}
    >
      <header className="widget-dashboard-heading">
        <div>
          <strong>{t("今日面板")}</strong>
          <span>
            {t("{count} 个小部件 · 向下滚动查看大分类", {
              count: activeIds.length,
            })}
          </span>
        </div>
        <button
          type="button"
          onClick={onManage}
          aria-label={t("管理小部件")}
        >
          <GearSix size={16} /> {t("管理")}
        </button>
      </header>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={activeIds} strategy={rectSortingStrategy}>
          <div className="widget-grid">
        {activeIds.map((id) => {
          const definition = definitions.get(id);
          if (!definition) return null;
          return (
            <SortableWidget
              key={id}
              id={id}
              size={preferences.sizes[id]}
              title={localize(definition.title, definition.titleEn)}
              remote={definition.dataSource === "remote"}
              onCycleSize={() => cycleSize(id)}
              onManage={() => onManageWidget(id)}
            >
              <WidgetBody
                  id={id}
                  size={preferences.sizes[id]}
                  preferences={preferences}
                  healthPreferences={healthPreferences}
                  now={now}
                  bookmarks={bookmarks}
                  workspace={workspace}
                  jobs={jobs}
                  dailyQuote={dailyQuote}
                  onOpen={onOpen}
                  onOpenBookmark={onOpenBookmark}
                  onPreferencesChange={onPreferencesChange}
                  onOpenHealth={onOpenHealth}
                />
            </SortableWidget>
          );
        })}
          </div>
        </SortableContext>
      </DndContext>
    </section>
  );
}

export function WidgetPreview({
  id,
  preferences,
  healthPreferences,
  now,
  bookmarks,
  workspace,
  jobs,
  onPreferencesChange,
  scenario,
  onScenarioChange,
  onSizeChange,
}: WidgetPreviewProps) {
  const { locale, localize } = useI18n();
  const definition = WIDGET_DEFINITIONS.find((widget) => widget.id === id);
  if (!definition) return null;
  const title = localize(definition.title, definition.titleEn);
  const usesSampleData = definition.dataSource === "remote";
  const previewPreferences = buildPreviewPreferences(id, preferences, now, scenario);
  const previewBookmarks = scenario === "empty" ? [] : bookmarks;
  const previewJobs = scenario === "empty" ? [] : jobs;
  const usesCalendarSamples = id === "calendar" && preferences.calendar.todos.length === 0 && scenario !== "empty";
  const handlePreviewPreferencesChange = (next: WidgetPreferences) => {
    if (!usesCalendarSamples) {
      onPreferencesChange(next);
      return;
    }
    onPreferencesChange({
      ...next,
      calendar: { ...next.calendar, todos: preferences.calendar.todos },
    });
  };
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const scenarios: Array<[WidgetPreviewScenario, string, string]> = [
    ["normal", "正常", "Normal"],
    ["empty", "空状态", "Empty"],
    ["offline", "离线", "Offline"],
    ["error", "异常", "Error"],
  ];
  return (
    <section
      className="widget-live-preview"
      aria-label={`${title} ${localize("实时预览", "live preview")}`}
    >
      <header>
        <div>
          <strong>{localize("画布预览", "Canvas preview")}</strong>
          <small>
            {usesSampleData
              ? localize("远程数据使用安全示例，布局、尺寸和状态与首页共用同一组件。", "Remote data uses safe samples; layout, sizing, and states use the same dashboard component.")
              : localize("使用本地数据；没有内容时会填充示例，方便检查最终效果。", "Uses local data and fills empty previews with samples so the final result is visible.")}
          </small>
        </div>
        <div className="widget-preview-context">
          <span>{locale}</span>
          <span>{timeZone}</span>
        </div>
      </header>
      <div className="widget-preview-toolbar">
        <div role="group" aria-label={localize("预览尺寸", "Preview size")}>
          <span>{localize("尺寸", "Size")}</span>
          {(["compact", "medium", "large"] as const).map((size) => (
            <button
              type="button"
              key={size}
              className={preferences.sizes[id] === size ? "is-active" : ""}
              aria-pressed={preferences.sizes[id] === size}
              onClick={() => onSizeChange(size)}
            >
              {size === "compact" ? localize("小", "S") : size === "medium" ? localize("中", "M") : localize("大", "L")}
            </button>
          ))}
        </div>
        <div role="group" aria-label={localize("预览场景", "Preview scenario")}>
          <span>{localize("场景", "State")}</span>
          {scenarios.map(([value, source, english]) => (
            <button
              type="button"
              key={value}
              className={scenario === value ? "is-active" : ""}
              aria-pressed={scenario === value}
              onClick={() => onScenarioChange(value)}
            >
              {localize(source, english)}
            </button>
          ))}
        </div>
      </div>
      <div className="widget-preview-stage">
        {scenario === "offline" && (
          <div className="widget-preview-state-note is-offline" role="status">
            <WifiSlash size={16} />
            <span>{localize("离线预览：本地任务仍可使用，联网数据会显示最近缓存。", "Offline preview: local tasks still work and remote widgets use their last cache.")}</span>
          </div>
        )}
        {scenario === "error" && (
          <div className="widget-preview-state-note is-error" role="status">
            <WarningCircle size={16} />
            <span>{localize("异常预览：展示清楚的原因、影响范围和恢复入口。", "Error preview: show the cause, impact, and a recovery action.")}</span>
          </div>
        )}
        <article
          className="home-widget widget-preview-card"
          data-widget-id={id}
          data-size={preferences.sizes[id]}
        >
          <header className="home-widget-header">
            <span><WidgetIcon id={id} size={18} /></span>
            <strong>{title}</strong>
            {usesSampleData && <small>{localize("示例数据", "Sample data")}</small>}
          </header>
          <WidgetBody
            id={id}
            size={preferences.sizes[id]}
            preferences={previewPreferences}
            healthPreferences={healthPreferences}
            now={now}
            bookmarks={previewBookmarks}
            workspace={workspace}
            jobs={previewJobs}
            dailyQuote={classicQuoteForDate(now)}
            onOpen={() => undefined}
            onOpenBookmark={() => undefined}
            onPreferencesChange={handlePreviewPreferencesChange}
            onOpenHealth={() => undefined}
            preview
            previewScenario={scenario}
          />
        </article>
      </div>
    </section>
  );
}

function buildPreviewPreferences(
  id: WidgetId,
  preferences: WidgetPreferences,
  now: Date,
  scenario: WidgetPreviewScenario,
): WidgetPreferences {
  if (id !== "calendar") return preferences;
  if (scenario === "empty") {
    return { ...preferences, calendar: { ...preferences.calendar, todos: [] } };
  }
  if (preferences.calendar.todos.length > 0) return preferences;
  return {
    ...preferences,
    calendar: {
      ...preferences.calendar,
      todos: buildCalendarPreviewTodos(now),
    },
  };
}

function buildCalendarPreviewTodos(now: Date): WidgetTodo[] {
  const today = localDateKey(now);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return [
    { id: "preview-overdue", title: "整理上线文档", date: localDateKey(yesterday), time: "17:00", priority: "high", reminderMinutes: 15, completed: false },
    { id: "preview-review", title: "产品评审", date: today, time: "09:30", priority: "high", reminderMinutes: 15, completed: false },
    { id: "preview-focus", title: "深度工作", date: today, time: "14:00", priority: "medium", reminderMinutes: 15, completed: false },
    { id: "preview-feedback", title: "回复用户反馈", date: today, time: "16:00", priority: "medium", reminderMinutes: 30, completed: false },
    { id: "preview-tomorrow", title: "准备周会材料", date: localDateKey(tomorrow), time: "10:00", priority: "low", reminderMinutes: 15, completed: false },
  ];
}

function SortableWidget({
  id,
  size,
  title,
  remote,
  onCycleSize,
  onManage,
  children,
}: {
  id: WidgetId;
  size: WidgetSize;
  title: string;
  remote: boolean;
  onCycleSize(): void;
  onManage(): void;
  children: ReactNode;
}) {
  const { t, localize } = useI18n();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <article
      ref={setNodeRef}
      className={`home-widget${isDragging ? " is-dragging" : ""}`}
      data-widget-id={id}
      data-size={size}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <header className="home-widget-header">
        <button
          type="button"
          className="widget-drag-handle"
          aria-label={`${localize("拖拽排序", "Drag to reorder")} ${title}`}
          {...attributes}
          {...listeners}
        >
          <DotsSixVertical size={17} />
        </button>
        <span><WidgetIcon id={id} size={18} /></span>
        <strong>{title}</strong>
        {remote && <small>{t("实时")}</small>}
        <span className="home-widget-actions">
          <button type="button" onClick={onCycleSize} aria-label={`${localize("切换尺寸", "Resize")} ${title}`}><ArrowsOut size={14} /></button>
          <button type="button" onClick={onManage} aria-label={`${localize("设置", "Configure")} ${title}`}><GearSix size={14} /></button>
        </span>
      </header>
      {children}
    </article>
  );
}

function WidgetBody({
  id,
  size,
  preferences,
  healthPreferences,
  now,
  bookmarks,
  workspace,
  jobs,
  dailyQuote,
  onOpen,
  onOpenBookmark,
  onPreferencesChange,
  onOpenHealth,
  preview = false,
  previewScenario = "normal",
}: {
  id: WidgetId;
  size: WidgetSize;
  preferences: WidgetPreferences;
  healthPreferences: BookmarkHealthPreferences;
  now: Date;
  bookmarks: BookmarkRecord[];
  workspace: WorkspaceLayout;
  jobs: AiJob[];
  dailyQuote: ClassicQuote;
  onOpen(url: string): void;
  onOpenBookmark(url: string): void;
  onPreferencesChange(next: WidgetPreferences): void;
  onOpenHealth(): void;
  preview?: boolean;
  previewScenario?: WidgetPreviewScenario;
}) {
  switch (id) {
    case "weather":
      return <WeatherWidget size={size} preferences={preferences} preview={preview} />;
    case "calendar":
      return <CalendarWidget size={size} now={now} preferences={preferences} onPreferencesChange={onPreferencesChange} preview={preview} previewScenario={previewScenario} />;
    case "world-clock":
      return <WorldClockWidget size={size} now={now} preferences={preferences} />;
    case "currency":
      return <CurrencyWidget size={size} preferences={preferences} preview={preview} />;
    case "hot-search":
      return <HotSearchWidget preferences={preferences} onOpen={onOpen} preview={preview} />;
    case "bookmark-stats":
      return <BookmarkStatsWidget bookmarks={bookmarks} workspace={workspace} showCoverage={preferences.display.bookmarkStatsShowCoverage} />;
    case "ai-progress":
      return <AiProgressWidget bookmarks={bookmarks} jobs={jobs} showUpdatedAt={preferences.display.aiProgressShowUpdatedAt} />;
    case "bookmark-health":
      return (
        <BookmarkHealthWidget
          bookmarks={bookmarks}
          preferences={healthPreferences}
          showDetails={preferences.display.bookmarkHealthShowDetails}
          onOpenHealth={onOpenHealth}
          preview={preview}
        />
      );
    case "recent-bookmarks":
      return <RecentBookmarksWidget limit={preferences.display.recentBookmarkLimit} bookmarks={bookmarks} onOpen={onOpenBookmark} />;
    case "tag-overview":
      return <TagOverviewWidget bookmarks={bookmarks} limit={preferences.display.tagLimit} />;
    case "focus-timer":
      return <FocusTimerWidget minutes={preferences.display.focusMinutes} />;
    case "quick-note":
      return <QuickNoteWidget maxLength={preferences.display.quickNoteMaxLength} storageKey={preview ? null : QUICK_NOTE_KEY} />;
    case "daily-quote":
      return <DailyQuoteWidget quote={dailyQuote} now={now} preferences={preferences} />;
  }
}

function BookmarkHealthWidget({
  bookmarks,
  preferences,
  showDetails,
  onOpenHealth,
  preview = false,
}: {
  bookmarks: BookmarkRecord[];
  preferences: BookmarkHealthPreferences;
  showDetails: boolean;
  onOpenHealth(): void;
  preview?: boolean;
}) {
  const { t } = useI18n();
  const [records, setRecords] = useState<BookmarkHealthRecord[]>([]);
  useEffect(() => {
    if (preview) {
      setRecords([]);
      return;
    }
    let mounted = true;
    const refresh = () =>
      void loadBookmarkHealthRecords().then((next) => {
        if (mounted) setRecords(next);
      });
    refresh();
    const timer = window.setInterval(refresh, 5_000);
    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, [preview]);
  const duplicates = useMemo(
    () =>
      detectDuplicateGroups(
        bookmarks,
        records,
        preferences.ignoredDuplicateKeys,
      ),
    [bookmarks, preferences.ignoredDuplicateKeys, records],
  );
  const summary = useMemo(
    () => summarizeBookmarkHealth(bookmarks, records, duplicates),
    [bookmarks, duplicates, records],
  );
  const coverage = summary.total
    ? Math.round((summary.checked / summary.total) * 100)
    : 0;
  const alerts =
    summary.confirmedDead + summary.suspectedDead + summary.duplicateGroups;
  return (
    <div className="health-widget widget-body">
      <div
        className="health-widget-ring"
        style={{ "--progress": `${coverage * 3.6}deg` } as React.CSSProperties}
      >
        <span><strong>{coverage}%</strong><small>{t("检测覆盖")}</small></span>
      </div>
      <div className="health-widget-copy">
        <strong>{alerts ? t("{count} 项需要查看", { count: alerts }) : t("当前没有健康提醒")}</strong>
        {showDetails && <span>{t("{duplicates} 组重复 · {dead} 条死链候选", {
          duplicates: summary.duplicateGroups,
          dead: summary.suspectedDead + summary.confirmedDead,
        })}</span>}
        <button type="button" onClick={onOpenHealth}>{t("打开书签体检")}</button>
      </div>
    </div>
  );
}

function buildPreviewWeatherForecast(preferences: WidgetPreferences): WeatherForecast {
  const imperial = preferences.weather.units === "imperial";
  const today = new Date();
  const codes = [1, 2, 61, 3, 80, 0, 2, 63];
  return {
    temperature: imperial ? 75 : 24,
    apparentTemperature: imperial ? 79 : 26,
    humidity: 68,
    windSpeed: imperial ? 7 : 12,
    code: codes[0]!,
    updatedAt: today.toISOString(),
    temperatureUnit: imperial ? "°F" : "°C",
    windSpeedUnit: imperial ? "mph" : "km/h",
    days: Array.from({ length: 8 }, (_, index) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + index);
      const high = imperial ? 75 + index : 24 + index;
      return {
        date: localDateKey(date),
        code: codes[index]!,
        high,
        low: imperial ? high - 9 : high - 6,
        precipitationProbability: index % 3 === 2 ? 60 : 20,
      };
    }),
  };
}

const PREVIEW_CURRENCY_PER_USD: Record<WidgetCurrencyCode, number> = {
  CNY: 7.18,
  USD: 1,
  EUR: 0.86,
  GBP: 0.74,
  JPY: 159.5,
  HKD: 7.8,
  SGD: 1.28,
  KRW: 1_385,
  INR: 87.2,
  CAD: 1.37,
  AUD: 1.54,
  NZD: 1.68,
  CHF: 0.8,
  SEK: 9.55,
  NOK: 10.1,
  DKK: 6.42,
  PLN: 3.65,
  BRL: 5.42,
  MXN: 18.4,
  ZAR: 17.6,
};

function buildPreviewCurrencyRates(
  base: WidgetCurrencyCode,
  quotes: WidgetCurrencyCode[],
): CurrencyRate[] {
  return quotes.map((quote) => ({
    base,
    quote,
    rate: PREVIEW_CURRENCY_PER_USD[quote] / PREVIEW_CURRENCY_PER_USD[base],
    date: localDateKey(new Date()),
  }));
}

function buildPreviewHotSearchFeed(
  platform: HotSearchPlatform,
  itemLimit: WidgetPreferences["hotSearch"]["itemLimit"],
  locale: AppLocale,
): HotSearchFeed {
  const count = itemLimit === "all" ? 50 : itemLimit;
  const isChinese = locale === "zh-CN" || locale === "zh-TW";
  const platformName: Record<HotSearchPlatform, string> = {
    baidu: isChinese ? "百度热搜" : "Baidu Trends",
    bilibili: isChinese ? "B站热门" : "Bilibili Trending",
    github: "GitHub Trending",
    "hacker-news": "Hacker News",
  };
  return {
    platform,
    updatedAt: Date.now(),
    items: Array.from({ length: count }, (_, index) => ({
      id: `preview-${platform}-${index + 1}`,
      title: isChinese
        ? `${platformName[platform]}示例条目 ${index + 1}`
        : `${platformName[platform]} sample item ${index + 1}`,
      url: "#",
      metric: index < 3 ? `${(9.8 - index * 1.2).toFixed(1)}k` : undefined,
    })),
  };
}

function WeatherWidget({
  size,
  preferences,
  preview = false,
}: {
  size: WidgetSize;
  preferences: WidgetPreferences;
  preview?: boolean;
}) {
  const { locale, t, localize } = useI18n();
  const selectedLocation = WEATHER_LOCATIONS.find(
    (item) => item.id === preferences.weather.locationId,
  ) ?? WEATHER_LOCATIONS[1]!;
  const location = preferences.weather.locationId === "custom"
    ? {
        ...selectedLocation,
        label: preferences.weather.customLocation.name || t("自定义"),
        labelEn: preferences.weather.customLocation.name || "Custom",
        country: preferences.weather.customLocation.country,
        countryEn: preferences.weather.customLocation.country,
        latitude: preferences.weather.customLocation.latitude,
        longitude: preferences.weather.customLocation.longitude,
      }
    : selectedLocation;
  const [forecast, setForecast] = useState<WeatherForecast>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  async function authorizeAndReload() {
    const serviceUrl = preferences.weather.provider === "custom"
      ? preferences.weather.customEndpoint
      : WEATHER_SERVICE_URL;
    if (!serviceUrl || !(await requestHostPermissions([serviceUrl]))) {
      setError(t("未获得天气服务域名授权"));
      return;
    }
    setReload((value) => value + 1);
  }
  useEffect(() => {
    if (preview) {
      setForecast(buildPreviewWeatherForecast(preferences));
      setError("");
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    void loadWeatherForecast(location.latitude, location.longitude, reload > 0, {
      provider: preferences.weather.provider,
      customEndpoint: preferences.weather.customEndpoint,
      units: preferences.weather.units,
      forecastDays: preferences.weather.forecastDays,
    })
      .then((value) => active && setForecast(value))
      .catch((reason) => active && setError(readableError(reason, locale)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [
    location.latitude,
    location.longitude,
    preferences.weather.provider,
    preferences.weather.customEndpoint,
    preferences.weather.units,
    preferences.weather.forecastDays,
    preview,
    reload,
  ]);
  if (loading && !forecast) return <WidgetLoading label={t("正在获取天气…")} />;
  if (error && !forecast) return <WidgetError message={error} onRetry={authorizeAndReload} />;
  if (!forecast) return null;
  return (
    <div className="weather-widget widget-body">
      <div className="weather-current">
        <span className="weather-symbol">{weatherSymbol(forecast.code)}</span>
        <div>
          <strong>{Math.round(forecast.temperature)}{forecast.temperatureUnit}</strong>
          <span>{weatherLabel(forecast.code, locale)} · {localize(location.label, location.labelEn)}</span>
        </div>
      </div>
      {preferences.weather.showDetails && <div className="weather-metrics">
        <span>{localize("体感", "Feels like")} {Math.round(forecast.apparentTemperature)}{forecast.temperatureUnit}</span>
        <span>{t("湿度 {value}%", { value: Math.round(forecast.humidity) })}</span>
        {size !== "compact" && <span>{localize("风速", "Wind")} {Math.round(forecast.windSpeed)} {forecast.windSpeedUnit}</span>}
      </div>}
      {preferences.weather.forecastDays > 0 && <div className="weather-days">
        {forecast.days.slice(1, preferences.weather.forecastDays + 1).map((day) => (
          <span key={day.date}>
            <small>{weekdayShort(day.date, locale)}</small>
            <b>{weatherSymbol(day.code)}</b>
            <em>{Math.round(day.high)}°/{Math.round(day.low)}°</em>
          </span>
        ))}
      </div>}
    </div>
  );
}

function CalendarWidget({
  size,
  now,
  preferences,
  onPreferencesChange,
  preview,
  previewScenario,
}: {
  size: WidgetSize;
  now: Date;
  preferences: WidgetPreferences;
  onPreferencesChange(next: WidgetPreferences): void;
  preview: boolean;
  previewScenario: WidgetPreviewScenario;
}) {
  const { locale, t, localize } = useI18n();
  const [cursor, setCursor] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
  const [todoTitle, setTodoTitle] = useState("");
  const [todoDate, setTodoDate] = useState(() => localDateKey(now));
  const [todoTime, setTodoTime] = useState("");
  const [todoPriority, setTodoPriority] = useState<WidgetTodoPriority>("medium");
  const [todoReminderMinutes, setTodoReminderMinutes] = useState<WidgetTodoReminderMinutes>(preferences.calendar.defaultReminderMinutes);
  const [todoDialogDate, setTodoDialogDate] = useState<string>();
  const weekStartsOn = resolveWeekStartsOn(preferences.calendar.weekStartsOn, locale);
  const days = useMemo(() => calendarDays(cursor, weekStartsOn), [cursor, weekStartsOn]);
  const visibleDays = preferences.calendar.view === "month"
    ? days
    : days.filter((day) => sameCalendarWeek(day.date, now, weekStartsOn)).slice(0, 7);
  const holidayRegion = resolveHolidayRegion(preferences.calendar.holidayRegion, locale);
  const todayKey = localDateKey(now);
  const todos = sortCalendarTodos(
    preferences.calendar.todos.filter((todo) => preferences.calendar.showCompleted || !todo.completed),
    preferences.calendar.taskSort,
  );
  const overdueTodos = todos.filter((todo) => !todo.completed && todo.date < todayKey);
  const todayTodos = todos.filter((todo) => todo.date === todayKey);
  const upcomingTodos = todos.filter((todo) => todo.date > todayKey);
  const nextReminder = todos.find((todo) => isCalendarReminderActive(todo, now));

  useEffect(() => {
    if (!todoDialogDate) return undefined;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setTodoDialogDate(undefined);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [todoDialogDate]);

  function openTodoDialog(date: Date | string) {
    const dateKey = typeof date === "string" ? date : localDateKey(date);
    setTodoTitle("");
    setTodoDate(dateKey);
    setTodoTime("");
    setTodoPriority("medium");
    setTodoReminderMinutes(preferences.calendar.defaultReminderMinutes);
    setTodoDialogDate(dateKey);
  }

  function updateTodos(nextTodos: WidgetPreferences["calendar"]["todos"]) {
    onPreferencesChange({
      ...preferences,
      calendar: { ...preferences.calendar, todos: nextTodos },
    });
  }
  function addTodo(event: FormEvent) {
    event.preventDefault();
    const title = todoTitle.trim();
    if (!title) return;
    updateTodos([...preferences.calendar.todos, {
      id: typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `todo-${Date.now()}`,
      title: title.slice(0, 120),
      date: todoDate || localDateKey(now),
      time: todoTime,
      priority: todoPriority,
      reminderMinutes: todoReminderMinutes,
      completed: false,
    }]);
    setTodoTitle("");
    setTodoTime("");
    setTodoDialogDate(undefined);
  }
  function toggleTodo(todo: WidgetTodo) {
    updateTodos(preferences.calendar.todos.map((item) => item.id === todo.id ? { ...item, completed: !item.completed } : item));
  }
  function deleteTodo(todo: WidgetTodo) {
    updateTodos(preferences.calendar.todos.filter((item) => item.id !== todo.id));
  }
  function renderTaskRows(items: WidgetTodo[], limit: number) {
    return items.slice(0, limit).map((todo) => (
      <label key={todo.id} className={`calendar-task-row priority-${todo.priority}${todo.completed ? " is-completed" : ""}`}>
        <input type="checkbox" checked={todo.completed} onChange={() => toggleTodo(todo)} />
        <span>
          <strong>{todo.title}</strong>
          <small>
            {todo.time || new Date(`${todo.date}T12:00:00`).toLocaleDateString(locale, { month: "short", day: "numeric" })}
          </small>
        </span>
        <em>{calendarPriorityLabel(todo.priority, locale)}</em>
        <button type="button" aria-label={localize("删除待办", "Delete task")} onClick={() => deleteTodo(todo)}><Trash size={13} /></button>
      </label>
    ));
  }
  const isTodayProductView = preferences.calendar.view === "today" || preferences.calendar.view === "agenda";
  const showCalendarError = preview && previewScenario === "error";
  return (
    <>
      <div className="calendar-widget widget-body">
        {preview && previewScenario === "offline" && (
          <div className="calendar-inline-state"><WifiSlash size={14} />{localize("离线可继续管理本地任务", "Local tasks remain available offline")}</div>
        )}

        {showCalendarError ? (
          <div className="calendar-state-panel">
            <WarningCircle size={24} />
            <strong>{localize("提醒权限暂不可用", "Reminder permission is unavailable")}</strong>
            <span>{localize("任务仍保存在本地，可继续添加和完成；只暂停小部件内提醒。", "Tasks remain local and editable; only in-widget reminders are paused.")}</span>
            <button type="button">{localize("重新检查", "Check again")}</button>
          </div>
        ) : isTodayProductView ? (
          todos.length === 0 ? (
            <div className="calendar-empty-state">
              <CalendarCheck size={28} />
              <strong>{localize("今天还没有计划", "Nothing planned yet")}</strong>
              <span>{localize("添加一件最重要的事，首页会按时间和优先级提醒。", "Add the most important thing first; the widget will organize it by time and priority.")}</span>
              <button type="button" onClick={() => openTodoDialog(now)}>{localize("添加任务", "Add task")}</button>
            </div>
          ) : (
            <div className="calendar-today-layout">
              <section className="calendar-timeline-panel">
                <header><strong>{localize("今天议程", "Today")}</strong><span>{todayTodos.length}</span></header>
                {todayTodos.length === 0 ? <small>{localize("今天没有定时任务", "No timed tasks today")}</small> : todayTodos.slice(0, size === "compact" ? 2 : 5).map((todo) => (
                  <button type="button" key={todo.id} className={`calendar-timeline-item priority-${todo.priority}`} onClick={() => toggleTodo(todo)}>
                    <time>{todo.time || localize("全天", "Anytime")}</time>
                    <span><strong>{todo.title}</strong><small>{todo.completed ? localize("已完成", "Done") : calendarPriorityLabel(todo.priority, locale)}</small></span>
                  </button>
                ))}
              </section>
              <section className="calendar-task-panel">
                {preferences.calendar.showOverdue && overdueTodos.length > 0 && (
                  <div className="calendar-task-group is-overdue">
                    <header><strong>{localize("逾期", "Overdue")}</strong><span>{overdueTodos.length}</span></header>
                    {renderTaskRows(overdueTodos, size === "compact" ? 1 : 3)}
                  </div>
                )}
                <div className="calendar-task-group">
                  <header><strong>{localize("今天", "Today")}</strong><span>{todayTodos.length}</span></header>
                  {renderTaskRows(todayTodos, size === "compact" ? 2 : 5)}
                </div>
                {preferences.calendar.view === "agenda" && upcomingTodos.length > 0 && (
                  <div className="calendar-task-group">
                    <header><strong>{localize("接下来", "Upcoming")}</strong><span>{upcomingTodos.length}</span></header>
                    {renderTaskRows(upcomingTodos, 4)}
                  </div>
                )}
              </section>
            </div>
          )
        ) : (
          <>
            <div className="calendar-toolbar">
              <strong>{new Intl.DateTimeFormat(locale, { year: "numeric", month: "long" }).format(cursor)}</strong>
              {size !== "compact" && (
                <span>
                  <button type="button" aria-label={t("上个月")} onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}><CaretLeft size={14} /></button>
                  <button type="button" aria-label={t("回到本月")} onClick={() => setCursor(new Date(now.getFullYear(), now.getMonth(), 1))}>{t("今")}</button>
                  <button type="button" aria-label={t("下个月")} onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}><CaretRight size={14} /></button>
                </span>
              )}
            </div>
            <div className="calendar-weekdays">{calendarWeekdays(locale, weekStartsOn).map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}</div>
            <div className={`calendar-days is-${preferences.calendar.view}`}>
              {visibleDays.map((day) => {
                const holiday = holidayRegion ? getRegionalHoliday(day.date, holidayRegion) : undefined;
                const isToday = sameDate(day.date, now);
                const taskCount = preferences.calendar.todos.filter((todo) => !todo.completed && todo.date === day.key).length;
                const dateLabel = new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric", weekday: "long" }).format(day.date);
                return (
                  <button
                    type="button"
                    key={day.key}
                    className={`${day.inMonth ? "" : "is-outside"}${isToday ? " is-today" : ""}${holiday ? " is-holiday" : ""}`}
                    title={holiday ? holidayLabel(holiday, locale) : localize("双击添加待办", "Double-click to add a task")}
                    aria-label={`${dateLabel}${taskCount ? `，${taskCount} ${localize("个待办", "tasks")}` : ""}`}
                    aria-current={isToday ? "date" : undefined}
                    onDoubleClick={() => openTodoDialog(day.date)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" && event.key !== " ") return;
                      event.preventDefault();
                      openTodoDialog(day.date);
                    }}
                  >
                    <b>{day.date.getDate()}</b>
                    {holiday && size !== "compact" && <small>{holidayLabel(holiday, locale)}</small>}
                    {taskCount > 0 && <span className="calendar-day-task-count" aria-hidden="true">{taskCount}</span>}
                    {preferences.calendar.showWeekNumbers && day.date.getDay() === weekStartsOn && <small className="calendar-week-number">W{isoWeekNumber(day.date)}</small>}
                  </button>
                );
              })}
            </div>
            <div className="calendar-legend"><i />{t("节假日")} <span>{localize("双击日期添加待办", "Double-click a date to add a task")}</span></div>
          </>
        )}

        {nextReminder && !showCalendarError && (
          <div className="calendar-next-reminder">
            <Bell size={14} />
            <span><strong>{localize("即将提醒", "Reminder")}</strong>{nextReminder.time} · {nextReminder.title}</span>
          </div>
        )}
      </div>

      {todoDialogDate && typeof document !== "undefined" && createPortal(
        <Modal
          title={`${localize("添加待办", "Add task")} · ${new Intl.DateTimeFormat(locale, { month: "long", day: "numeric" }).format(new Date(`${todoDialogDate}T12:00:00`))}`}
          onClose={() => setTodoDialogDate(undefined)}
        >
          <form className="modal-form calendar-todo-modal-form" onSubmit={addTodo}>
            <label>
              <span>{localize("待办内容", "Task")}</span>
              <input aria-label={localize("待办内容", "Task title")} value={todoTitle} maxLength={120} autoFocus placeholder={localize("要完成什么？", "What needs to be done?")} onChange={(event) => setTodoTitle(event.target.value)} />
            </label>
            <div className="field-grid">
              <label>
                <span>{localize("日期", "Date")}</span>
                <input aria-label={localize("待办日期", "Task date")} type="date" value={todoDate} onChange={(event) => setTodoDate(event.target.value)} />
              </label>
              <label>
                <span>{localize("时间（可选）", "Time (optional)")}</span>
                <input aria-label={localize("待办时间", "Task time")} type="time" value={todoTime} onChange={(event) => setTodoTime(event.target.value)} />
              </label>
              <label>
                <span>{localize("优先级", "Priority")}</span>
                <select aria-label={localize("任务优先级", "Task priority")} value={todoPriority} onChange={(event) => setTodoPriority(event.target.value as WidgetTodoPriority)}>
                  <option value="high">{localize("高优先级", "High priority")}</option>
                  <option value="medium">{localize("中优先级", "Medium priority")}</option>
                  <option value="low">{localize("低优先级", "Low priority")}</option>
                </select>
              </label>
              <label>
                <span>{localize("提前提醒", "Reminder")}</span>
                <select aria-label={localize("提醒时间", "Reminder time")} value={todoReminderMinutes} onChange={(event) => setTodoReminderMinutes(Number(event.target.value) as WidgetTodoReminderMinutes)}>
                  <option value={0}>{localize("不提醒", "No reminder")}</option>
                  <option value={5}>{localize("提前 5 分钟", "5 minutes before")}</option>
                  <option value={15}>{localize("提前 15 分钟", "15 minutes before")}</option>
                  <option value={30}>{localize("提前 30 分钟", "30 minutes before")}</option>
                  <option value={60}>{localize("提前 1 小时", "1 hour before")}</option>
                </select>
              </label>
            </div>
            <small>{localize("待办保存在当前设备；未填写时间时不会触发定时提醒。", "Tasks stay on this device. Timed reminders require a time.")}</small>
            <div className="calendar-todo-modal-actions">
              <button type="button" className="secondary-button" onClick={() => setTodoDialogDate(undefined)}>{t("取消")}</button>
              <button type="submit" className="primary-button" disabled={!todoTitle.trim()}>{localize("添加待办", "Add task")}</button>
            </div>
          </form>
        </Modal>,
        document.body,
      )}
    </>
  );
}

function sortCalendarTodos(
  todos: WidgetTodo[],
  sort: WidgetPreferences["calendar"]["taskSort"],
) {
  const priorityRank: Record<WidgetTodoPriority, number> = { high: 0, medium: 1, low: 2 };
  return [...todos].sort((left, right) => {
    if (left.completed !== right.completed) return Number(left.completed) - Number(right.completed);
    if (sort === "created") return 0;
    if (sort === "priority-time") {
      const priority = priorityRank[left.priority] - priorityRank[right.priority];
      if (priority !== 0) return priority;
    }
    const date = left.date.localeCompare(right.date);
    if (date !== 0) return date;
    return (left.time || "23:59").localeCompare(right.time || "23:59");
  });
}

function calendarPriorityLabel(priority: WidgetTodoPriority, locale: AppLocale) {
  if (locale === "en") return priority === "high" ? "High" : priority === "medium" ? "Medium" : "Low";
  if (locale === "zh-TW") return priority === "high" ? "高優先級" : priority === "medium" ? "中優先級" : "低優先級";
  if (locale === "ja") return priority === "high" ? "高" : priority === "medium" ? "中" : "低";
  if (locale === "ko") return priority === "high" ? "높음" : priority === "medium" ? "중간" : "낮음";
  return priority === "high" ? "高优先级" : priority === "medium" ? "中优先级" : "低优先级";
}

function isCalendarReminderActive(todo: WidgetTodo, now: Date) {
  if (todo.completed || !todo.time || todo.reminderMinutes <= 0) return false;
  const dueAt = new Date(`${todo.date}T${todo.time}:00`);
  if (Number.isNaN(dueAt.getTime())) return false;
  const reminderAt = dueAt.getTime() - todo.reminderMinutes * 60_000;
  return now.getTime() >= reminderAt && now.getTime() <= dueAt.getTime();
}

function WorldClockWidget({
  size,
  now,
  preferences,
}: {
  size: WidgetSize;
  now: Date;
  preferences: WidgetPreferences;
}) {
  const { locale, localize } = useI18n();
  const clocks = preferences.worldClock.clockIds
    .map((id) => WORLD_CLOCKS.find((clock) => clock.id === id))
    .filter((clock): clock is (typeof WORLD_CLOCKS)[number] => Boolean(clock));
  const hour12 = preferences.worldClock.hourCycle === "auto"
    ? undefined
    : preferences.worldClock.hourCycle === "12";
  return (
    <div className={`world-clock-widget widget-body is-${preferences.worldClock.style}`}>
      {clocks.map((clock) => {
        const time = new Intl.DateTimeFormat(locale, {
          timeZone: clock.zone,
          hour: "2-digit",
          minute: "2-digit",
          second: size === "large" ? "2-digit" : undefined,
          hour12,
        }).format(now);
        const day = new Intl.DateTimeFormat(locale, {
          timeZone: clock.zone,
          weekday: "short",
          month: "numeric",
          day: "numeric",
        }).format(now);
        const angles = clockHandAngles(now, clock.zone);
        return (
          <div key={clock.id}>
            <span><b>{clock.flag}</b>{localize(clock.city, clock.cityEn)}</span>
            {preferences.worldClock.style === "analog" ? (
              <span className="analog-clock" aria-label={time}>
                <i className="analog-hour" style={{ transform: `rotate(${angles.hour}deg)` }} />
                <i className="analog-minute" style={{ transform: `rotate(${angles.minute}deg)` }} />
                <i className="analog-second" style={{ transform: `rotate(${angles.second}deg)` }} />
              </span>
            ) : <strong>{time}</strong>}
            {preferences.worldClock.showDate && <small>{day}</small>}
          </div>
        );
      })}
    </div>
  );
}

function CurrencyWidget({
  size,
  preferences,
  preview = false,
}: {
  size: WidgetSize;
  preferences: WidgetPreferences;
  preview?: boolean;
}) {
  const { locale, t } = useI18n();
  const [base, setBase] = useState<WidgetCurrencyCode>(preferences.currency.base);
  const [amount, setAmount] = useState("100");
  const [rates, setRates] = useState<CurrencyRate[]>([]);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const quotes = preferences.currency.quotes.filter((quote) => quote !== base);
  if (quotes.length === 0 && preferences.currency.base !== base) {
    quotes.push(preferences.currency.base);
  }
  useEffect(() => setBase(preferences.currency.base), [preferences.currency.base]);
  async function authorizeAndReload() {
    const serviceUrl = preferences.currency.provider === "custom"
      ? preferences.currency.customEndpoint
      : CURRENCY_SERVICE_URL;
    if (!serviceUrl || !(await requestHostPermissions([serviceUrl]))) {
      setError(t("未获得汇率服务域名授权"));
      return;
    }
    setReload((value) => value + 1);
  }
  useEffect(() => {
    if (preview) {
      setError("");
      setRates(buildPreviewCurrencyRates(base, quotes));
      return;
    }
    let active = true;
    setError("");
    setRates([]);
    void loadCurrencyRates(base, quotes, reload > 0, {
      provider: preferences.currency.provider,
      customEndpoint: preferences.currency.customEndpoint,
    })
      .then((value) => active && setRates(value))
      .catch((reason) => active && setError(readableError(reason, locale)));
    return () => { active = false; };
  }, [base, quotes.join(","), preferences.currency.provider, preferences.currency.customEndpoint, preview, reload]);
  const numericAmount = Math.max(0, Number(amount) || 0);
  return (
    <div className="currency-widget widget-body">
      <div className="currency-row">
        <input aria-label={t("换算金额")} inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value.replace(/[^\d.]/g, ""))} />
        <select aria-label={t("源货币")} value={base} onChange={(event) => setBase(event.target.value as WidgetCurrencyCode)}>
          {WIDGET_CURRENCIES.map((currency) => <option key={currency.code} value={currency.code}>{currency.code}</option>)}
        </select>
      </div>
      <div className="currency-results" aria-label={t("目标货币")}>
        {quotes.map((quote) => {
          const rate = rates.find((item) => item.quote === quote);
          return (
            <div className="currency-result" key={quote}>
              <strong>{rate ? (numericAmount * rate.rate).toLocaleString(locale, { maximumFractionDigits: size === "large" ? 4 : 2 }) : "—"}</strong>
              <span>{quote}</span>
              {rate && <small>1 {base} = {rate.rate.toFixed(4)}</small>}
            </div>
          );
        })}
      </div>
      {error ? (
        <button className="widget-inline-error" onClick={() => void authorizeAndReload()}><ArrowClockwise size={13} /> {error}</button>
      ) : (
        <small className="currency-caption">{rates[0]?.date ?? t("加载中")} · {quotes.length} {locale === "zh-CN" ? "种目标货币" : "currencies"}</small>
      )}
    </div>
  );
}

function HotSearchWidget({
  preferences,
  onOpen,
  preview = false,
}: {
  preferences: WidgetPreferences;
  onOpen(url: string): void;
  preview?: boolean;
}) {
  const { locale, t } = useI18n();
  const [platform, setPlatform] = useState<HotSearchPlatform>(preferences.hotSearch.defaultPlatform);
  const [feed, setFeed] = useState<HotSearchFeed>();
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (!preferences.hotSearch.platforms.includes(platform)) {
      setPlatform(preferences.hotSearch.defaultPlatform);
    }
  }, [platform, preferences.hotSearch.defaultPlatform, preferences.hotSearch.platforms]);
  async function selectPlatform(next: HotSearchPlatform) {
    if (!(await requestHostPermissions(hotSearchServiceUrls(next)))) {
      setError(t("未获得该榜单服务域名授权"));
      return;
    }
    setPlatform(next);
    if (next === platform) setReload((value) => value + 1);
  }
  async function authorizeAndReload() {
    if (!(await requestHostPermissions(hotSearchServiceUrls(platform)))) {
      setError(t("未获得该榜单服务域名授权"));
      return;
    }
    setReload((value) => value + 1);
  }
  useEffect(() => {
    if (preview) {
      setFeed(buildPreviewHotSearchFeed(platform, preferences.hotSearch.itemLimit, locale));
      setError("");
      return;
    }
    let active = true;
    setFeed(undefined);
    setError("");
    void loadHotSearchFeed(platform, reload > 0, preferences.hotSearch.itemLimit)
      .then((value) => active && setFeed(value))
      .catch((reason) => active && setError(readableError(reason, locale)));
    return () => { active = false; };
  }, [platform, preferences.hotSearch.itemLimit, locale, preview, reload]);
  const labels: Array<[HotSearchPlatform, string]> = ([
    ["baidu", locale === "zh-CN" || locale === "zh-TW" ? "百度" : "Baidu"],
    ["bilibili", locale === "zh-CN" || locale === "zh-TW" ? "B站" : "Bilibili"],
    ["github", "GitHub"],
    ["hacker-news", "HN"],
  ] as Array<[HotSearchPlatform, string]>).filter(([id]) => preferences.hotSearch.platforms.includes(id));
  return (
    <div className="hot-search-widget widget-body">
      <div className="hot-platforms">
        {labels.map(([id, label]) => (
          <button type="button" key={id} className={platform === id ? "is-active" : ""} onClick={() => void selectPlatform(id)}>{label}</button>
        ))}
      </div>
      {error ? <WidgetError message={error} onRetry={authorizeAndReload} /> : !feed ? <WidgetLoading label={t("正在读取榜单…")} /> : (
        <ol className="hot-search-list">
          {feed.items.map((item, index) => (
            <li key={item.id}>
              <button type="button" onClick={() => onOpen(item.url)}>
                <b>{index + 1}</b><span>{item.title}</span>{item.metric && <small>{item.metric}</small>}
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function BookmarkStatsWidget({ bookmarks, workspace, showCoverage }: { bookmarks: BookmarkRecord[]; workspace: WorkspaceLayout; showCoverage: boolean }) {
  const { t } = useI18n();
  const category = workspace.categories.find((item) => item.id === UNCATEGORIZED_CATEGORY_ID);
  const groupCount = workspace.categories.reduce((sum, item) => sum + item.groups.length, 0);
  const groupedCount = workspace.categories.reduce(
    (sum, item) => sum + item.groups.reduce((groupSum, group) => groupSum + group.bookmarkIds.length, 0),
    0,
  );
  const tagged = bookmarks.filter((bookmark) => bookmark.aiTags.length > 0).length;
  return (
    <div className="stats-widget widget-body">
      <div><strong>{bookmarks.length}</strong><span>{t("全部书签")}</span></div>
      <div><strong>{workspace.categories.length}</strong><span>{t("大分类")}</span></div>
      <div><strong>{groupCount}</strong><span>{t("小分组")}</span></div>
      <div><strong>{category?.bookmarkIds.length ?? 0}</strong><span>{t("待整理")}</span></div>
      {showCoverage && <div className="stats-progress"><span style={{ width: `${bookmarks.length ? Math.round((tagged / bookmarks.length) * 100) : 0}%` }} /><small>{t("AI 标签覆盖 {tagged}/{total}", { tagged, total: bookmarks.length })}</small></div>}
      <small className="stats-footnote">{t("已进入小分组 {grouped} 个 · 隐藏 {hidden} 个", { grouped: groupedCount, hidden: workspace.hiddenBookmarkIds.length })}</small>
    </div>
  );
}

function AiProgressWidget({ bookmarks, jobs, showUpdatedAt }: { bookmarks: BookmarkRecord[]; jobs: AiJob[]; showUpdatedAt: boolean }) {
  const { locale, t } = useI18n();
  const latest = jobs[0];
  const tagged = bookmarks.filter((bookmark) => bookmark.aiTags.length > 0).length;
  const coverage = bookmarks.length ? Math.round((tagged / bookmarks.length) * 100) : 0;
  const progress = latest?.bookmarkIds.length
    ? Math.round((latest.processed / latest.bookmarkIds.length) * 100)
    : coverage;
  return (
    <div className="ai-progress-widget widget-body">
      <div className="ai-progress-ring" style={{ "--progress": `${progress * 3.6}deg` } as React.CSSProperties}>
        <span><strong>{progress}%</strong><small>{latest ? t("当前任务") : t("标签覆盖")}</small></span>
      </div>
      <div className="ai-progress-copy">
        <strong>{latest ? aiStatusText(latest.status, latest.phase, locale) : t("尚无任务")}</strong>
        <span>{latest
          ? t("已处理 {processed} · 失败 {failed}", { processed: latest.processed, failed: latest.failed })
          : t("{tagged}/{total} 个书签已有 AI 标签", { tagged, total: bookmarks.length })}</span>
        {latest && showUpdatedAt && <small>{t("{time} 更新", { time: new Date(latest.updatedAt).toLocaleString(locale, { hour: "2-digit", minute: "2-digit" }) })}</small>}
      </div>
    </div>
  );
}

function RecentBookmarksWidget({ limit, bookmarks, onOpen }: { limit: number; bookmarks: BookmarkRecord[]; onOpen(url: string): void }) {
  const { locale, t } = useI18n();
  const recent = [...bookmarks]
    .filter((bookmark) => bookmark.dateAdded)
    .sort((left, right) => (right.dateAdded ?? 0) - (left.dateAdded ?? 0))
    .slice(0, limit);
  return (
    <div className="recent-widget widget-body">
      {recent.length === 0 ? <p className="widget-empty">{t("暂无带时间记录的书签")}</p> : recent.map((bookmark) => (
        <button key={bookmark.id} type="button" onClick={() => onOpen(bookmark.url)}>
          <span>{bookmark.title.slice(0, 1).toUpperCase()}</span>
          <b>{bookmark.title}</b>
          <small>{bookmark.dateAdded ? relativeTime(bookmark.dateAdded, locale) : ""}</small>
        </button>
      ))}
    </div>
  );
}

function TagOverviewWidget({ bookmarks, limit }: { bookmarks: BookmarkRecord[]; limit: number }) {
  const { t } = useI18n();
  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const bookmark of bookmarks) {
      for (const tag of [...bookmark.tags, ...bookmark.aiTags]) {
        const normalized = tag.trim();
        if (normalized) counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
      }
    }
    return [...counts].sort((left, right) => right[1] - left[1]).slice(0, limit);
  }, [bookmarks, limit]);
  return (
    <div className="tag-overview-widget widget-body">
      {tags.length ? tags.map(([tag, count], index) => (
        <span key={tag} style={{ "--tag-weight": Math.max(0.78, 1.18 - index * 0.035) } as React.CSSProperties}>{tag}<small>{count}</small></span>
      )) : <p className="widget-empty">{t("完成 AI 标签任务后会生成标签雷达")}</p>}
    </div>
  );
}

function FocusTimerWidget({ minutes: focusMinutes }: { minutes: number }) {
  const { t } = useI18n();
  const [seconds, setSeconds] = useState(focusMinutes * 60);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    setRunning(false);
    setSeconds(focusMinutes * 60);
  }, [focusMinutes]);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSeconds((value) => {
        if (value <= 1) {
          setRunning(false);
          return 0;
        }
        return value - 1;
      });
    }, 1_000);
    return () => window.clearInterval(timer);
  }, [running]);
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const remainder = String(seconds % 60).padStart(2, "0");
  const progress = 1 - seconds / (focusMinutes * 60);
  return (
    <div className="focus-widget widget-body">
      <div className="focus-time"><strong>{minutes}:{remainder}</strong><span>{t("专注一个清晰的小目标")}</span></div>
      <div className="focus-track"><span style={{ width: `${progress * 100}%` }} /></div>
      <div className="focus-actions">
        <button type="button" onClick={() => setRunning((value) => !value)}>{running ? <Pause size={16} weight="fill" /> : <Play size={16} weight="fill" />}{running ? t("暂停") : t("开始")}</button>
        <button type="button" onClick={() => { setRunning(false); setSeconds(focusMinutes * 60); }}><Stop size={15} />{t("重置")}</button>
      </div>
    </div>
  );
}

function QuickNoteWidget({ maxLength, storageKey = QUICK_NOTE_KEY }: { maxLength: number; storageKey?: string | null }) {
  const { t } = useI18n();
  const [note, setNote] = useState(() => {
    if (!storageKey) return "";
    try { return localStorage.getItem(storageKey) ?? ""; } catch { return ""; }
  });
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!storageKey) return;
    const timer = window.setTimeout(() => {
      try { localStorage.setItem(storageKey, note.slice(0, maxLength)); } catch { /* local-only note */ }
      setSaved(true);
      window.setTimeout(() => setSaved(false), 900);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [maxLength, note, storageKey]);
  return (
    <div className="quick-note-widget widget-body">
      <textarea aria-label={t("快捷便签内容")} value={note.slice(0, maxLength)} maxLength={maxLength} onChange={(event) => { setSaved(false); setNote(event.target.value); }} placeholder={t("写下今天最重要的事情…")} />
      <small>{saved ? <><Check size={12} /> {t("已保存在本机")}</> : `${Math.min(note.length, maxLength)}/${maxLength}`}</small>
    </div>
  );
}

function DailyQuoteWidget({ quote, now, preferences }: { quote: ClassicQuote; now: Date; preferences: WidgetPreferences }) {
  const { locale } = useI18n();
  const collection = preferences.display.dailyQuoteCollection === "auto"
    ? locale === "zh-CN" || locale === "zh-TW" ? "chinese" : "global"
    : preferences.display.dailyQuoteCollection;
  const visibleQuote = collection === "global" ? globalQuoteForDate(now) : quote;
  return (
    <div className="quote-widget widget-body">
      <blockquote>“{visibleQuote.text}”</blockquote>
      {preferences.display.dailyQuoteShowSource && <span>{visibleQuote.source}</span>}
    </div>
  );
}

function WidgetLoading({ label }: { label: string }) {
  return <div className="widget-loading"><i /><span>{label}</span></div>;
}

function WidgetError({ message, onRetry }: { message: string; onRetry(): void | Promise<void> }) {
  const { t } = useI18n();
  return <div className="widget-error"><span>{message}</span><button type="button" onClick={() => void onRetry()}><ArrowClockwise size={14} />{t("授权并重试")}</button></div>;
}

function calendarDays(cursor: Date, weekStartsOn: 0 | 1) {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const offset = (first.getDay() - weekStartsOn + 7) % 7;
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    return {
      date,
      key: localDateKey(date),
      inMonth: date.getMonth() === cursor.getMonth(),
    };
  });
}

function sameDate(left: Date, right: Date) {
  return left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth() && left.getDate() === right.getDate();
}

function sameCalendarWeek(left: Date, right: Date, weekStartsOn: 0 | 1) {
  const weekStart = (date: Date) => {
    const value = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    value.setDate(value.getDate() - ((value.getDay() - weekStartsOn + 7) % 7));
    return value.getTime();
  };
  return weekStart(left) === weekStart(right);
}

function weekdayShort(value: string, locale: AppLocale) {
  return new Intl.DateTimeFormat(locale, { weekday: "short" }).format(new Date(`${value}T12:00:00`));
}

function calendarWeekdays(locale: AppLocale, weekStartsOn: 0 | 1) {
  return Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat(locale, { weekday: "narrow" }).format(
      new Date(2026, 7, 2 + weekStartsOn + index, 12),
    ),
  );
}

function resolveWeekStartsOn(
  preference: WidgetPreferences["calendar"]["weekStartsOn"],
  locale: AppLocale,
): 0 | 1 {
  if (preference === "sunday") return 0;
  if (preference === "monday") return 1;
  return locale === "en" ? 0 : 1;
}

function resolveHolidayRegion(
  preference: WidgetPreferences["calendar"]["holidayRegion"],
  locale: AppLocale,
) {
  if (preference === "none") return undefined;
  if (preference !== "auto") return preference;
  if (locale === "zh-CN" || locale === "zh-TW") return "CN" as const;
  if (locale === "ja") return "JP" as const;
  if (locale === "ko") return "KR" as const;
  return "US" as const;
}

function localDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isoWeekNumber(date: Date) {
  const value = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  value.setUTCDate(value.getUTCDate() + 4 - (value.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(value.getUTCFullYear(), 0, 1));
  return Math.ceil((((value.getTime() - yearStart.getTime()) / 86_400_000) + 1) / 7);
}

function clockHandAngles(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  }).formatToParts(date);
  const numberPart = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  const hour = numberPart("hour");
  const minute = numberPart("minute");
  const second = numberPart("second");
  return {
    hour: (hour % 12) * 30 + minute * 0.5,
    minute: minute * 6 + second * 0.1,
    second: second * 6,
  };
}

function weatherSymbol(code: number) {
  if (code === 0) return "☀️";
  if (code <= 3) return "⛅";
  if (code <= 48) return "🌫️";
  if (code <= 67) return "🌧️";
  if (code <= 77) return "🌨️";
  if (code <= 82) return "🌦️";
  if (code <= 86) return "❄️";
  return "⛈️";
}

function weatherLabel(code: number, locale: AppLocale) {
  const labels: Record<AppLocale, readonly string[]> = {
    "zh-CN": ["晴", "多云", "有雾", "有雨", "有雪", "阵雨", "阵雪", "雷雨"],
    "zh-TW": ["晴朗", "多雲", "有霧", "有雨", "有雪", "陣雨", "陣雪", "雷雨"],
    ja: ["晴れ", "曇り", "霧", "雨", "雪", "にわか雨", "にわか雪", "雷雨"],
    ko: ["맑음", "흐림", "안개", "비", "눈", "소나기", "눈 소나기", "뇌우"],
    en: ["Clear", "Cloudy", "Foggy", "Rain", "Snow", "Showers", "Snow showers", "Thunderstorm"],
  };
  const index = code === 0 ? 0 : code <= 3 ? 1 : code <= 48 ? 2 : code <= 67 ? 3 : code <= 77 ? 4 : code <= 82 ? 5 : code <= 86 ? 6 : 7;
  return labels[locale][index];
}

function aiStatusText(status: AiJob["status"], phase: AiJob["phase"] | undefined, locale: AppLocale) {
  const localized: Record<Exclude<AppLocale, "zh-CN">, {
    phases: Partial<Record<NonNullable<AiJob["phase"]>, string>>;
    statuses: Record<AiJob["status"], string>;
    processing: string;
  }> = {
    en: {
      phases: { planning: "Planning categories", tagging: "Tagging and categorizing", "waiting-retry": "Waiting to retry failed items", grouping: "Planning groups", rebuilding: "Rebuilding workspace" },
      statuses: { queued: "Waiting", running: "Processing", paused: "Paused", cancelled: "Cancelled", failed: "Task failed", completed: "Latest task completed" },
      processing: "Processing",
    },
    "zh-TW": {
      phases: { planning: "正在規劃一級分類", tagging: "正在加上標籤與分類", "waiting-retry": "等待重試失敗項目", grouping: "正在規劃全域分組", rebuilding: "正在重建工作區" },
      statuses: { queued: "等待處理", running: "正在處理", paused: "已暫停", cancelled: "已取消", failed: "任務失敗", completed: "最近任務已完成" },
      processing: "正在處理",
    },
    ja: {
      phases: { planning: "カテゴリーを計画中", tagging: "タグ付けと分類を実行中", "waiting-retry": "失敗項目の再試行待ち", grouping: "グループを計画中", rebuilding: "ワークスペースを再構築中" },
      statuses: { queued: "待機中", running: "処理中", paused: "一時停止", cancelled: "キャンセル済み", failed: "タスク失敗", completed: "最新タスク完了" },
      processing: "処理中",
    },
    ko: {
      phases: { planning: "카테고리 계획 중", tagging: "태그 및 분류 처리 중", "waiting-retry": "실패 항목 재시도 대기 중", grouping: "그룹 계획 중", rebuilding: "작업 공간 재구성 중" },
      statuses: { queued: "대기 중", running: "처리 중", paused: "일시 중지됨", cancelled: "취소됨", failed: "작업 실패", completed: "최근 작업 완료" },
      processing: "처리 중",
    },
  };
  if (locale !== "zh-CN") {
    const labels = localized[locale];
    if (phase && phase !== "completed" && (status === "queued" || status === "running" || status === "failed")) {
      return labels.phases[phase] ?? labels.processing;
    }
    return labels.statuses[status];
  }
  const phaseLabels: Partial<Record<NonNullable<AiJob["phase"]>, string>> = {
    planning: "正在规划一级分类",
    tagging: "正在打标签与分类",
    "waiting-retry": "等待失败项重试",
    grouping: "正在全局规划分组",
    rebuilding: "正在重建工作区",
  };
  if (
    phase &&
    phase !== "completed" &&
    (status === "queued" || status === "running" || status === "failed")
  ) {
    return phaseLabels[phase] ?? "正在处理";
  }
  const labels: Record<AiJob["status"], string> = {
    queued: "等待处理",
    running: "正在处理",
    paused: "已暂停",
    cancelled: "已取消",
    failed: "任务失败",
    completed: "最近任务已完成",
  };
  return labels[status];
}

function relativeTime(timestamp: number, locale: AppLocale) {
  const days = Math.max(0, Math.floor((Date.now() - timestamp) / 86_400_000));
  if (locale !== "zh-CN") {
    const words: Record<Exclude<AppLocale, "zh-CN">, { today: string; yesterday: string; days(count: number): string }> = {
      en: { today: "Today", yesterday: "Yesterday", days: (count) => `${count} days ago` },
      "zh-TW": { today: "今天", yesterday: "昨天", days: (count) => `${count} 天前` },
      ja: { today: "今日", yesterday: "昨日", days: (count) => `${count}日前` },
      ko: { today: "오늘", yesterday: "어제", days: (count) => `${count}일 전` },
    };
    if (days === 0) return words[locale].today;
    if (days === 1) return words[locale].yesterday;
    if (days < 30) return words[locale].days(days);
    return new Date(timestamp).toLocaleDateString(locale, { month: "numeric", day: "numeric" });
  }
  if (days === 0) return "今天";
  if (days === 1) return "昨天";
  if (days < 30) return `${days} 天前`;
  return new Date(timestamp).toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" });
}

function readableError(error: unknown, locale: AppLocale) {
  if (error instanceof Error && locale === "zh-CN") return error.message;
  if (error instanceof Error) {
    if (error.message.includes("自定义接口")) {
      return {
        "zh-TW": "請先設定自訂介面位址",
        ja: "カスタムエンドポイントを設定してください",
        ko: "사용자 지정 엔드포인트를 먼저 설정하세요",
        en: "Configure the custom endpoint first",
      }[locale as Exclude<AppLocale, "zh-CN">];
    }
    if (/\d{3}/.test(error.message)) return error.message;
  }
  return {
    "zh-CN": "数据暂时不可用",
    "zh-TW": "資料暫時無法使用",
    ja: "データを一時的に利用できません",
    ko: "데이터를 일시적으로 사용할 수 없습니다",
    en: "Data is temporarily unavailable",
  }[locale];
}

function holidayLabel(holiday: string, locale: AppLocale) {
  if (locale === "zh-CN") return holiday;
  const labels: Record<Exclude<AppLocale, "zh-CN">, Record<string, string>> = {
    "zh-TW": { 元旦: "元旦", 劳动节: "勞動節", 国庆节: "國慶節", 清明节: "清明節", 春节: "春節", 端午节: "端午節", 中秋节: "中秋節", 美国独立日: "美國獨立日", 感恩节: "感恩節", 圣诞节: "聖誕節", 建国纪念日: "建國紀念日", 宪法纪念日: "憲法紀念日", 文化日: "文化日", 三一节: "三一節", 光复节: "光復節", 开天节: "開天節", 节礼日: "節禮日" },
    ja: { 元旦: "元日", 劳动节: "労働節", 国庆节: "国慶節", 清明节: "清明節", 春节: "春節", 端午节: "端午節", 中秋节: "中秋節", 美国独立日: "米国独立記念日", 感恩节: "感謝祭", 圣诞节: "クリスマス", 建国纪念日: "建国記念の日", 宪法纪念日: "憲法記念日", 文化日: "文化の日", 三一节: "三一節", 光复节: "光復節", 开天节: "開天節", 节礼日: "ボクシング・デー" },
    ko: { 元旦: "신정", 劳动节: "노동절", 国庆节: "국경절", 清明节: "청명절", 春节: "춘절", 端午节: "단오절", 中秋节: "중추절", 美国独立日: "미국 독립기념일", 感恩节: "추수감사절", 圣诞节: "크리스마스", 建国纪念日: "건국기념일", 宪法纪念日: "헌법기념일", 文化日: "문화의 날", 三一节: "삼일절", 光复节: "광복절", 开天节: "개천절", 节礼日: "박싱 데이" },
    en: { 元旦: "New Year's Day", 劳动节: "Labor Day", 国庆节: "National Day", 清明节: "Qingming Festival", 春节: "Spring Festival", 端午节: "Dragon Boat Festival", 中秋节: "Mid-Autumn Festival", 美国独立日: "Independence Day", 感恩节: "Thanksgiving", 圣诞节: "Christmas Day", 建国纪念日: "National Foundation Day", 宪法纪念日: "Constitution Memorial Day", 文化日: "Culture Day", 三一节: "Independence Movement Day", 光复节: "Liberation Day", 开天节: "National Foundation Day", 节礼日: "Boxing Day" },
  };
  return labels[locale][holiday] ?? holiday;
}
