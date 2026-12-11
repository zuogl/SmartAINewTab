import {
  ArrowClockwise,
  ArrowsLeftRight,
  ArrowsOut,
  Bell,
  CalendarCheck,
  CaretLeft,
  CaretRight,
  Check,
  ClockClockwise,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Copy,
  DotsSixVertical,
  Drop,
  GearSix,
  Layout,
  MagnifyingGlass,
  MapPin,
  MoonStars,
  Pause,
  PencilSimple,
  Play,
  Plus,
  PushPin,
  ShieldCheck,
  Stop,
  Sun,
  Thermometer,
  Trash,
  WarningCircle,
  WifiSlash,
  Wind,
  X,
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
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { classicQuoteForDate, globalQuoteForDate, type ClassicQuote } from "@/domain/classicQuotes";
import { UNCATEGORIZED_CATEGORY_ID } from "@/domain/layout";
import type {
  AiJob,
  BookmarkHealthPreferences,
  BookmarkHealthRecord,
  BookmarkRecord,
  WidgetCurrencyCode,
  WidgetGoogleTrendsGeo,
  WidgetId,
  WidgetPreferences,
  WidgetSize,
  WidgetTodo,
  WidgetTodoPriority,
  WidgetTodoReminderMinutes,
  WidgetWeatherLocationId,
  WidgetWeatherSavedCity,
  WorkspaceLayout,
} from "@/domain/types";
import {
  detectDuplicateGroups,
  summarizeBookmarkHealth,
} from "@/domain/bookmarkHealth";
import { loadBookmarkHealthRecords } from "@/services/bookmarkHealth";
import {
  computeBalancedWidgetSizes,
  getRegionalHoliday,
  GOOGLE_TRENDS_REGIONS,
  HOT_SEARCH_PLATFORMS,
  MAX_ACTIVE_WIDGETS,
  resolveWidgetGridSpans,
  WEATHER_LOCATIONS,
  WIDGET_CURRENCIES,
  WIDGET_DEFINITIONS,
  WORLD_CLOCKS,
  type WidgetGridSpan,
} from "@/domain/widgets";
import {
  allHotSearchServiceUrls,
  convertWithRateMatrix,
  CURRENCY_SERVICE_URL,
  hotSearchServiceUrls,
  loadCurrencyRates,
  loadHotSearchFeed,
  loadWeatherForecast,
  peekCachedHotSearchFeed,
  searchWeatherLocations,
  WEATHER_GEOCODING_URL,
  WEATHER_SERVICE_URL,
  type CurrencyRate,
  type GeocodedWeatherLocation,
  type HotSearchFeed,
  type HotSearchPlatform,
  type WeatherForecast,
} from "@/services/widgetData";
import { hasHostPermission, requestHostPermissions } from "@/services/hostPermissions";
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
  const activeIds = preferences.activeIds.slice(0, MAX_ACTIVE_WIDGETS);
  const definitions = new Map(WIDGET_DEFINITIONS.map((widget) => [widget.id, widget]));
  const gridSpans = useMemo(
    () => resolveWidgetGridSpans(activeIds, preferences.sizes),
    [activeIds, preferences.sizes],
  );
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
  function applyBalancedLayout() {
    const balanced = computeBalancedWidgetSizes(activeIds);
    onPreferencesChange({
      ...preferences,
      sizes: { ...preferences.sizes, ...balanced },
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
        <div className="widget-dashboard-heading-actions">
          <button
            type="button"
            className="widget-balance-button"
            onClick={applyBalancedLayout}
            title={localize("自动按当前数量对齐 12 列网格，消除空缺", "Auto-balance widget sizes to fill rows cleanly")}
          >
            <Layout size={15} /> {localize("均衡排版", "Auto-fit")}
          </button>
          <button
            type="button"
            onClick={onManage}
            aria-label={t("管理小部件")}
          >
            <GearSix size={16} /> {t("管理")}
          </button>
        </div>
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
              span={gridSpans[id] ?? 4}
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
  const isHotSearchReadingPreview = id === "hot-search";
  const usesSampleData = definition.dataSource === "remote" && (!isHotSearchReadingPreview || scenario !== "normal");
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
      className={`widget-live-preview${isHotSearchReadingPreview ? " is-hot-search-reading-preview" : ""}`}
      aria-label={`${title} ${localize("实时预览", "live preview")}`}
    >
      <header>
        <div>
          <strong>{isHotSearchReadingPreview ? localize("榜单阅读预览", "Readable list preview") : localize("画布预览", "Canvas preview")}</strong>
          <small>
            {isHotSearchReadingPreview
              ? localize("正常场景读取当前平台榜单，并在设置中放大字号；首页仍按小部件实际尺寸展示。", "The normal state loads the selected live feed with larger text here; the dashboard keeps the actual widget size.")
              : usesSampleData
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
  span,
  title,
  remote,
  onCycleSize,
  onManage,
  children,
}: {
  id: WidgetId;
  size: WidgetSize;
  span: WidgetGridSpan;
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
  const sizeBadge =
    size === "compact"
      ? localize("小", "S")
      : size === "medium"
        ? localize("中", "M")
        : localize("大", "L");
  return (
    <article
      ref={setNodeRef}
      className={`home-widget${isDragging ? " is-dragging" : ""}`}
      data-widget-id={id}
      data-size={size}
      data-col-span={span}
      style={{
        "--widget-span": span,
        transform: CSS.Transform.toString(transform),
        transition,
      } as React.CSSProperties}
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
        <span className="home-widget-icon"><WidgetIcon id={id} size={18} /></span>
        <strong>{title}</strong>
        {remote && <small className="home-widget-live-badge">{t("实时")}</small>}
        <span className="home-widget-actions">
          <button
            type="button"
            className="widget-size-pill-button"
            onClick={onCycleSize}
            title={localize("点击切换卡片尺寸（小 / 中 / 大）", "Cycle widget size (S / M / L)")}
            aria-label={`${localize("切换尺寸", "Resize")} ${title}`}
          >
            <span>{sizeBadge}</span>
            <ArrowsOut size={13} />
          </button>
          <button
            type="button"
            onClick={onManage}
            title={localize("小部件设置", "Widget settings")}
            aria-label={`${localize("设置", "Configure")} ${title}`}
          >
            <GearSix size={14} />
          </button>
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
      return (
        <WeatherWidget
          size={size}
          preferences={preferences}
          onPreferencesChange={onPreferencesChange}
          preview={preview}
        />
      );
    case "calendar":
      return <CalendarWidget size={size} now={now} preferences={preferences} onPreferencesChange={onPreferencesChange} preview={preview} previewScenario={previewScenario} />;
    case "world-clock":
      return <WorldClockWidget size={size} now={now} preferences={preferences} />;
    case "currency":
      return (
        <CurrencyWidget
          size={size}
          preferences={preferences}
          onPreferencesChange={onPreferencesChange}
          preview={preview}
        />
      );
    case "hot-search":
      return (
        <HotSearchWidget
          size={size}
          preferences={preferences}
          onPreferencesChange={onPreferencesChange}
          onOpen={onOpen}
          preview={preview}
          previewScenario={previewScenario}
        />
      );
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
  const baseTemp = imperial ? 75 : 24;
  return {
    temperature: baseTemp,
    apparentTemperature: imperial ? 79 : 26,
    humidity: 68,
    windSpeed: imperial ? 7 : 12,
    code: codes[0]!,
    updatedAt: today.toISOString(),
    temperatureUnit: imperial ? "°F" : "°C",
    windSpeedUnit: imperial ? "mph" : "km/h",
    hours: Array.from({ length: 18 }, (_, index) => {
      const slot = new Date(today.getTime() + index * 3_600_000);
      const offset = Math.round(Math.sin((index / 6) * Math.PI) * (imperial ? 5 : 3));
      return {
        time: `${localDateKey(slot)}T${String(slot.getHours()).padStart(2, "0")}:00`,
        temperature: baseTemp + offset,
        code: codes[index % 4]!,
        precipitationProbability: index % 4 === 2 ? 45 : 10,
      };
    }),
    days: Array.from({ length: 8 }, (_, index) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + index);
      const high = imperial ? 78 + index : 26 + index;
      return {
        date: localDateKey(date),
        code: codes[index]!,
        high,
        low: imperial ? high - 10 : high - 6,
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
  const definition = HOT_SEARCH_PLATFORMS.find((item) => item.id === platform)!;
  const platformName = isChinese ? definition.label : definition.labelEn;
  return {
    platform,
    updatedAt: Date.now(),
    items: Array.from({ length: count }, (_, index) => ({
      id: `preview-${platform}-${index + 1}`,
      title: isChinese
        ? `${platformName}示例条目 ${index + 1}`
        : `${platformName} sample item ${index + 1}`,
      url: "#",
      metric: index < 3 ? `${(9.8 - index * 1.2).toFixed(1)}k` : undefined,
    })),
  };
}

function WeatherWidget({
  size,
  preferences,
  onPreferencesChange,
  preview = false,
}: {
  size: WidgetSize;
  preferences: WidgetPreferences;
  onPreferencesChange(next: WidgetPreferences): void;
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
  const pinnedCities = preferences.weather.pinnedCities ?? [];
  const [forecast, setForecast] = useState<WeatherForecast>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeocodedWeatherLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  function updateWeather(nextWeather: WidgetPreferences["weather"]) {
    onPreferencesChange({
      ...preferences,
      weather: nextWeather,
      weatherLocationId: nextWeather.locationId,
    });
  }

  function toggleUnits() {
    updateWeather({
      ...preferences.weather,
      units: preferences.weather.units === "metric" ? "imperial" : "metric",
    });
  }

  function applyCitySelection(city: {
    id?: WidgetWeatherLocationId;
    label: string;
    labelEn?: string;
    country: string;
    countryEn?: string;
    latitude: number;
    longitude: number;
  }, pinCity = false) {
    const builtIn = city.id && WEATHER_LOCATIONS.some((item) => item.id === city.id && item.id !== "custom")
      ? city.id
      : undefined;
    const savedCity: WidgetWeatherSavedCity = {
      id: builtIn ?? `geo-${city.latitude.toFixed(3)},${city.longitude.toFixed(3)}`,
      label: city.label,
      labelEn: city.labelEn || city.label,
      country: city.country,
      countryEn: city.countryEn || city.country,
      latitude: city.latitude,
      longitude: city.longitude,
    };
    const nextPinned = pinCity
      ? [savedCity, ...pinnedCities.filter((item) => item.id !== savedCity.id)].slice(0, 5)
      : pinnedCities;
    updateWeather({
      ...preferences.weather,
      locationId: builtIn ?? "custom",
      customLocation: builtIn
        ? preferences.weather.customLocation
        : {
            name: city.label,
            country: city.country,
            latitude: city.latitude,
            longitude: city.longitude,
          },
      pinnedCities: nextPinned,
    });
    setPickerOpen(false);
    setCityQuery("");
    setSearchResults([]);
    setSearchError("");
  }

  function removePinnedCity(cityId: string) {
    updateWeather({
      ...preferences.weather,
      pinnedCities: pinnedCities.filter((item) => item.id !== cityId),
    });
  }

  async function handleCitySearch(event: FormEvent) {
    event.preventDefault();
    const trimmed = cityQuery.trim();
    if (!trimmed) return;
    setSearching(true);
    setSearchError("");
    try {
      const granted = await requestHostPermissions([WEATHER_GEOCODING_URL]);
      if (!granted) {
        setSearchError(localize("未获得城市搜索域名授权", "City search permission was not granted"));
        return;
      }
      const results = await searchWeatherLocations(trimmed, locale);
      setSearchResults(results);
      if (results.length === 0) {
        setSearchError(localize("未找到匹配城市，请尝试中文全称或英文名", "No matching cities found"));
      }
    } catch (reason) {
      setSearchError(readableError(reason, locale));
    } finally {
      setSearching(false);
    }
  }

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

  const todaySummary = forecast?.days[0];
  const upcomingDays = forecast
    ? forecast.days.slice(1, preferences.weather.forecastDays + 1)
    : [];
  const tempRange = upcomingDays.length > 0
    ? {
        min: Math.min(...upcomingDays.map((item) => item.low)),
        max: Math.max(...upcomingDays.map((item) => item.high)),
      }
    : undefined;
  const hourlySlots = useMemo(() => {
    if (!forecast?.hours || forecast.hours.length === 0) return [];
    const sampled = forecast.hours.filter((_, index) => index % 3 === 0).slice(0, 6);
    return sampled;
  }, [forecast?.hours]);

  if (loading && !forecast) return <WidgetLoading label={t("正在获取天气…")} />;
  if (error && !forecast) return <WidgetError message={error} onRetry={authorizeAndReload} />;
  if (!forecast) return null;

  return (
    <div className="weather-widget widget-body">
      <div className="weather-topbar">
        <button
          type="button"
          className={`weather-city-pill${pickerOpen ? " is-open" : ""}`}
          onClick={() => setPickerOpen((open) => !open)}
          aria-expanded={pickerOpen}
          aria-label={localize("切换或搜索城市", "Switch or search city")}
        >
          <MapPin size={13} weight="fill" />
          <span>{localize(location.label, location.labelEn)}</span>
        </button>
        <div className="weather-quick-actions">
          <button
            type="button"
            className="weather-unit-toggle"
            onClick={toggleUnits}
            aria-label={localize("切换温度单位", "Toggle temperature unit")}
            title={localize("切换 °C / °F", "Toggle °C / °F")}
          >
            {preferences.weather.units === "metric" ? "°C" : "°F"}
          </button>
          <button
            type="button"
            className={`widget-mini-refresh${loading ? " is-spinning" : ""}`}
            onClick={() => void authorizeAndReload()}
            aria-label={localize("刷新天气", "Refresh weather")}
            title={localize("刷新天气", "Refresh weather")}
          >
            <ArrowClockwise size={13} />
          </button>
        </div>
      </div>

      {pickerOpen && (
        <div className="weather-city-drawer" role="region" aria-label={localize("城市切换", "City switcher")}>
          <form className="weather-city-search-form" onSubmit={(event) => void handleCitySearch(event)}>
            <MagnifyingGlass size={13} />
            <input
              aria-label={localize("搜索城市名称", "Search city name")}
              value={cityQuery}
              onChange={(event) => setCityQuery(event.target.value)}
              placeholder={localize("输入城市名（如 杭州、Tokyo）", "City name (e.g. Hangzhou, Tokyo)")}
            />
            <button type="submit" disabled={searching || !cityQuery.trim()}>
              {searching ? "…" : localize("搜索", "Go")}
            </button>
          </form>
          {searchError && <small className="weather-search-error">{searchError}</small>}
          {searchResults.length > 0 && (
            <div className="weather-search-results">
              {searchResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    applyCitySelection(
                      {
                        label: item.name,
                        labelEn: item.name,
                        country: [item.admin1, item.country].filter(Boolean).join(" · "),
                        countryEn: [item.admin1, item.country].filter(Boolean).join(" · "),
                        latitude: item.latitude,
                        longitude: item.longitude,
                      },
                      true,
                    )
                  }
                >
                  <strong>{item.name}</strong>
                  <small>{[item.admin1, item.country].filter(Boolean).join(" · ")}</small>
                  <PushPin size={12} />
                </button>
              ))}
            </div>
          )}
          <div className="weather-pinned-chips">
            {pinnedCities.map((city) => (
              <span key={city.id} className="weather-pinned-chip">
                <button
                  type="button"
                  onClick={() =>
                    applyCitySelection({
                      id: WEATHER_LOCATIONS.some((loc) => loc.id === city.id)
                        ? (city.id as WidgetWeatherLocationId)
                        : undefined,
                      label: city.label,
                      labelEn: city.labelEn,
                      country: city.country,
                      countryEn: city.countryEn,
                      latitude: city.latitude,
                      longitude: city.longitude,
                    })
                  }
                >
                  {localize(city.label, city.labelEn)}
                </button>
                <button
                  type="button"
                  className="weather-pinned-remove"
                  aria-label={`${localize("移除常用城市", "Remove pinned city")} ${city.label}`}
                  onClick={() => removePinnedCity(city.id)}
                >
                  <X size={10} />
                </button>
              </span>
            ))}
            {WEATHER_LOCATIONS.filter(
              (item) =>
                ["beijing", "shanghai", "hangzhou", "shenzhen", "tokyo", "new-york"].includes(item.id) &&
                !pinnedCities.some((pinned) => pinned.id === item.id),
            )
              .slice(0, Math.max(0, 5 - pinnedCities.length))
              .map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`weather-preset-chip${preferences.weather.locationId === preset.id ? " is-active" : ""}`}
                  onClick={() =>
                    applyCitySelection({
                      id: preset.id,
                      label: preset.label,
                      labelEn: preset.labelEn,
                      country: preset.country,
                      countryEn: preset.countryEn,
                      latitude: preset.latitude,
                      longitude: preset.longitude,
                    })
                  }
                >
                  {localize(preset.label, preset.labelEn)}
                </button>
              ))}
          </div>
        </div>
      )}

      <div className="weather-current">
        <span className={`weather-symbol ${weatherToneClass(forecast.code)}`} aria-hidden="true">
          <WeatherGlyph code={forecast.code} size={size === "large" ? 44 : 34} />
        </span>
        <div className="weather-current-main">
          <div className="weather-temp-row">
            <strong>{Math.round(forecast.temperature)}{forecast.temperatureUnit}</strong>
            {todaySummary && (
              <span className="weather-hi-lo" aria-label={localize("今日最高与最低温", "Today high and low")}>
                ↑{Math.round(todaySummary.high)}° ↓{Math.round(todaySummary.low)}°
              </span>
            )}
          </div>
          <span className="weather-condition-line">
            {weatherLabel(forecast.code, locale)}
            {todaySummary && todaySummary.precipitationProbability >= 20
              ? ` · ${localize("降水", "Rain")} ${Math.round(todaySummary.precipitationProbability)}%`
              : ""}
          </span>
        </div>
      </div>

      {preferences.weather.showDetails && (
        <div className="weather-metrics">
          <span>
            <Thermometer size={12} />
            {localize("体感", "Feels like")} {Math.round(forecast.apparentTemperature)}{forecast.temperatureUnit}
          </span>
          <span>
            <Drop size={12} />
            {t("湿度 {value}%", { value: Math.round(forecast.humidity) })}
          </span>
          <span>
            <Wind size={12} />
            {Math.round(forecast.windSpeed)} {forecast.windSpeedUnit}
          </span>
        </div>
      )}

      {size !== "compact" && hourlySlots.length > 0 && (
        <div className="weather-hourly-strip" aria-label={localize("逐小时趋势", "Hourly trend")}>
          {hourlySlots.map((slot) => (
            <div key={slot.time} className="weather-hour-cell">
              <small>{slot.time.slice(11, 16)}</small>
              <span className={`weather-mini-glyph ${weatherToneClass(slot.code)}`}>
                <WeatherGlyph code={slot.code} size={15} />
              </span>
              <strong>{Math.round(slot.temperature)}°</strong>
            </div>
          ))}
        </div>
      )}

      {preferences.weather.forecastDays > 0 && upcomingDays.length > 0 && (
        <div className="weather-days">
          {upcomingDays.map((day) => {
            const span = Math.max(1, (tempRange?.max ?? day.high) - (tempRange?.min ?? day.low));
            const leftPct = Math.round(((day.low - (tempRange?.min ?? day.low)) / span) * 100);
            const widthPct = Math.max(18, Math.round(((day.high - day.low) / span) * 100));
            return (
              <span key={day.date} className="weather-day-card">
                <small>{weekdayShort(day.date, locale)}</small>
                <b className={`weather-day-glyph ${weatherToneClass(day.code)}`}>
                  <WeatherGlyph code={day.code} size={18} />
                </b>
                <em className="weather-day-temps">
                  {Math.round(day.high)}° / {Math.round(day.low)}°
                </em>
                <span className="weather-range-track" aria-hidden="true">
                  <i style={{ left: `${leftPct}%`, width: `${Math.min(100 - leftPct, widthPct)}%` }} />
                </span>
                {day.precipitationProbability >= 30 && (
                  <small className="weather-day-rain">{Math.round(day.precipitationProbability)}%</small>
                )}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

const CALENDAR_TOOLTIP_CLOSE_DELAY_MS = 180;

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
  const [editingTodoId, setEditingTodoId] = useState<string>();
  const [activeTooltipDate, setActiveTooltipDate] = useState<string>();
  const tooltipCloseTimerRef = useRef<number | undefined>(undefined);
  const tooltipIdPrefix = useId();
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
      if (event.key === "Escape") closeTodoDialog();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [todoDialogDate]);

  useEffect(() => () => {
    if (tooltipCloseTimerRef.current !== undefined) {
      window.clearTimeout(tooltipCloseTimerRef.current);
    }
  }, []);

  function cancelTooltipClose() {
    if (tooltipCloseTimerRef.current === undefined) return;
    window.clearTimeout(tooltipCloseTimerRef.current);
    tooltipCloseTimerRef.current = undefined;
  }

  function showTooltip(dateKey: string, hasTodos: boolean) {
    cancelTooltipClose();
    if (hasTodos) setActiveTooltipDate(dateKey);
  }

  function scheduleTooltipClose(dateKey: string) {
    cancelTooltipClose();
    tooltipCloseTimerRef.current = window.setTimeout(() => {
      setActiveTooltipDate((current) => current === dateKey ? undefined : current);
      tooltipCloseTimerRef.current = undefined;
    }, CALENDAR_TOOLTIP_CLOSE_DELAY_MS);
  }

  function openTodoDialog(date: Date | string) {
    const dateKey = typeof date === "string" ? date : localDateKey(date);
    cancelTooltipClose();
    setActiveTooltipDate(undefined);
    setEditingTodoId(undefined);
    setTodoTitle("");
    setTodoDate(dateKey);
    setTodoTime("");
    setTodoPriority("medium");
    setTodoReminderMinutes(preferences.calendar.defaultReminderMinutes);
    setTodoDialogDate(dateKey);
  }

  function openTodoEditor(todo: WidgetTodo) {
    cancelTooltipClose();
    setActiveTooltipDate(undefined);
    setEditingTodoId(todo.id);
    setTodoTitle(todo.title);
    setTodoDate(todo.date);
    setTodoTime(todo.time);
    setTodoPriority(todo.priority);
    setTodoReminderMinutes(todo.reminderMinutes);
    setTodoDialogDate(todo.date);
  }

  function closeTodoDialog() {
    setTodoDialogDate(undefined);
    setEditingTodoId(undefined);
  }

  function updateTodos(nextTodos: WidgetPreferences["calendar"]["todos"]) {
    onPreferencesChange({
      ...preferences,
      calendar: { ...preferences.calendar, todos: nextTodos },
    });
  }
  function saveTodo(event: FormEvent) {
    event.preventDefault();
    const title = todoTitle.trim();
    if (!title) return;
    const todoFields = {
      title: title.slice(0, 120),
      date: todoDate || localDateKey(now),
      time: todoTime,
      priority: todoPriority,
      reminderMinutes: todoReminderMinutes,
    };
    if (editingTodoId) {
      updateTodos(preferences.calendar.todos.map((todo) =>
        todo.id === editingTodoId ? { ...todo, ...todoFields } : todo,
      ));
    } else {
      updateTodos([...preferences.calendar.todos, {
        id: typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `todo-${Date.now()}`,
        ...todoFields,
        completed: false,
      }]);
    }
    setTodoTitle("");
    setTodoTime("");
    closeTodoDialog();
  }
  function toggleTodo(todo: WidgetTodo) {
    updateTodos(preferences.calendar.todos.map((item) => item.id === todo.id ? { ...item, completed: !item.completed } : item));
  }
  function deleteTodo(todo: WidgetTodo) {
    updateTodos(preferences.calendar.todos.filter((item) => item.id !== todo.id));
    if (editingTodoId === todo.id) closeTodoDialog();
  }
  function renderTaskRows(items: WidgetTodo[], limit: number) {
    return items.slice(0, limit).map((todo) => (
      <div key={todo.id} className={`calendar-task-row priority-${todo.priority}${todo.completed ? " is-completed" : ""}`}>
        <input
          type="checkbox"
          checked={todo.completed}
          aria-label={`${localize(todo.completed ? "恢复待办" : "完成待办", todo.completed ? "Mark task active" : "Complete task")} ${todo.title}`}
          onChange={() => toggleTodo(todo)}
        />
        <span>
          <strong>{todo.title}</strong>
          <small>
            {todo.time || new Date(`${todo.date}T12:00:00`).toLocaleDateString(locale, { month: "short", day: "numeric" })}
          </small>
        </span>
        <em>{calendarPriorityLabel(todo.priority, locale)}</em>
        <button type="button" aria-label={`${localize("编辑待办", "Edit task")} ${todo.title}`} onClick={() => openTodoEditor(todo)}><PencilSimple size={13} /></button>
        <button type="button" aria-label={`${localize("删除待办", "Delete task")} ${todo.title}`} onClick={() => deleteTodo(todo)}><Trash size={13} /></button>
      </div>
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
              {visibleDays.map((day, dayIndex) => {
                const holiday = holidayRegion ? getRegionalHoliday(day.date, holidayRegion) : undefined;
                const isToday = sameDate(day.date, now);
                const taskCount = preferences.calendar.todos.filter((todo) => !todo.completed && todo.date === day.key).length;
                const dayTodos = todos.filter((todo) => todo.date === day.key);
                const tooltipOpen = dayTodos.length > 0 && activeTooltipDate === day.key;
                const tooltipId = `${tooltipIdPrefix}-${day.key}`;
                const tooltipTasks = dayTodos.slice(0, 5);
                const hiddenTaskCount = dayTodos.length - tooltipTasks.length;
                const dateLabel = new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric", weekday: "long" }).format(day.date);
                const shortDateLabel = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(day.date);
                return (
                  <div
                    key={day.key}
                    className="calendar-day-cell"
                    onMouseEnter={() => showTooltip(day.key, dayTodos.length > 0)}
                    onMouseLeave={() => scheduleTooltipClose(day.key)}
                    onFocusCapture={() => showTooltip(day.key, dayTodos.length > 0)}
                    onBlurCapture={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                        setActiveTooltipDate((current) => current === day.key ? undefined : current);
                      }
                    }}
                  >
                    <button
                      type="button"
                      className={`calendar-day-button${day.inMonth ? "" : " is-outside"}${isToday ? " is-today" : ""}${holiday ? " is-holiday" : ""}`}
                      title={dayTodos.length === 0 ? (holiday ? holidayLabel(holiday, locale) : localize("双击添加待办", "Double-click to add a task")) : undefined}
                      aria-label={`${dateLabel}${taskCount ? `，${taskCount} ${localize("个待办", "tasks")}` : ""}`}
                      aria-haspopup={dayTodos.length > 0 ? "dialog" : undefined}
                      aria-expanded={dayTodos.length > 0 ? tooltipOpen : undefined}
                      aria-controls={tooltipOpen ? tooltipId : undefined}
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
                    {tooltipOpen && (
                      <section
                        id={tooltipId}
                        role="dialog"
                        aria-label={`${shortDateLabel} ${localize("事项", "tasks")}`}
                        className={`calendar-day-tooltip ${preferences.calendar.view === "week" || dayIndex >= 21 ? "is-above" : "is-below"}`}
                        onMouseEnter={() => showTooltip(day.key, true)}
                        onMouseLeave={() => scheduleTooltipClose(day.key)}
                      >
                        <header>
                          <strong>
                            <span>{shortDateLabel}</span>
                            <em>{calendarTodoCountLabel(dayTodos.length, locale)}</em>
                          </strong>
                          <button
                            type="button"
                            aria-label={localize("添加当天事项", "Add task for this date")}
                            onClick={() => openTodoDialog(day.key)}
                          >
                            <Plus size={12} />
                            <span>{localize("添加", "Add")}</span>
                          </button>
                        </header>
                        {holiday && <small>{holidayLabel(holiday, locale)}</small>}
                        {tooltipTasks.map((todo) => (
                          <div
                            key={todo.id}
                            className={`calendar-day-tooltip-item${todo.completed ? " is-completed" : ""}`}
                          >
                            <input
                              type="checkbox"
                              checked={todo.completed}
                              aria-label={`${localize(todo.completed ? "恢复待办" : "完成待办", todo.completed ? "Mark task active" : "Complete task")} ${todo.title}`}
                              onChange={() => toggleTodo(todo)}
                            />
                            <button
                              type="button"
                              className="calendar-day-tooltip-edit"
                              aria-label={`${localize("编辑待办", "Edit task")} ${todo.title}`}
                              onClick={() => openTodoEditor(todo)}
                            >
                              <time>{todo.time || localize("全天", "Anytime")}</time>
                              <b>{todo.title}</b>
                              <PencilSimple size={10} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="calendar-day-tooltip-delete"
                              aria-label={`${localize("删除待办", "Delete task")} ${todo.title}`}
                              onClick={() => deleteTodo(todo)}
                            >
                              <Trash size={12} />
                            </button>
                          </div>
                        ))}
                        {hiddenTaskCount > 0 && (
                          <span className="calendar-day-tooltip-more">
                            {calendarMoreTodosLabel(hiddenTaskCount, locale)}
                          </span>
                        )}
                      </section>
                    )}
                  </div>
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
          title={`${localize(editingTodoId ? "编辑待办" : "添加待办", editingTodoId ? "Edit task" : "Add task")} · ${new Intl.DateTimeFormat(locale, { month: "long", day: "numeric" }).format(new Date(`${todoDialogDate}T12:00:00`))}`}
          onClose={closeTodoDialog}
        >
          <form className="modal-form calendar-todo-modal-form" onSubmit={saveTodo}>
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
              <button type="button" className="secondary-button" onClick={closeTodoDialog}>{t("取消")}</button>
              <button type="submit" className="primary-button" disabled={!todoTitle.trim()}>
                {localize(editingTodoId ? "保存修改" : "添加待办", editingTodoId ? "Save changes" : "Add task")}
              </button>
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

function calendarTodoCountLabel(count: number, locale: AppLocale) {
  if (locale === "zh-CN") return `${count} 项`;
  if (locale === "zh-TW") return `${count} 項`;
  if (locale === "ja") return `${count}件`;
  if (locale === "ko") return `${count}개`;
  return `${count} ${count === 1 ? "task" : "tasks"}`;
}

function calendarMoreTodosLabel(count: number, locale: AppLocale) {
  if (locale === "zh-CN") return `还有 ${count} 项`;
  if (locale === "zh-TW") return `還有 ${count} 項`;
  if (locale === "ja") return `ほか ${count}件`;
  if (locale === "ko") return `${count}개 더 있음`;
  return `${count} more`;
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
  const [scrubberOpen, setScrubberOpen] = useState(false);
  const [offsetMinutes, setOffsetMinutes] = useState(0);
  const [copiedId, setCopiedId] = useState<string>();
  const clocks = preferences.worldClock.clockIds
    .map((id) => WORLD_CLOCKS.find((clock) => clock.id === id))
    .filter((clock): clock is (typeof WORLD_CLOCKS)[number] => Boolean(clock));
  const hour12 = preferences.worldClock.hourCycle === "auto"
    ? undefined
    : preferences.worldClock.hourCycle === "12";
  const showRelative = preferences.worldClock.showRelativeOffset ?? true;
  const effectiveNow = useMemo(
    () => (offsetMinutes === 0 ? now : new Date(now.getTime() + offsetMinutes * 60_000)),
    [now, offsetMinutes],
  );
  const localZone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    [],
  );

  function copyClockTime(clock: (typeof WORLD_CLOCKS)[number], formattedTime: string, dayText: string) {
    const cityName = localize(clock.city, clock.cityEn);
    const payload = `${cityName} ${formattedTime} (${dayText})`;
    void navigator.clipboard?.writeText(payload).catch(() => undefined);
    setCopiedId(clock.id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === clock.id ? undefined : current));
    }, 1200);
  }

  return (
    <div
      className={`world-clock-shell widget-body${offsetMinutes !== 0 ? " is-scrubbing" : ""}`}
    >
      <div className="world-clock-toolbar">
        <button
          type="button"
          className={`world-clock-scrub-toggle${scrubberOpen || offsetMinutes !== 0 ? " is-active" : ""}`}
          onClick={() => setScrubberOpen((open) => !open)}
          aria-expanded={scrubberOpen}
          aria-label={localize("时差推演", "Time shift converter")}
        >
          <ClockClockwise size={13} />
          <span>
            {offsetMinutes === 0
              ? localize("时差推演", "Time shift")
              : `${offsetMinutes > 0 ? "+" : ""}${formatHoursDelta(offsetMinutes / 60)}`}
          </span>
        </button>
        {offsetMinutes !== 0 && (
          <button
            type="button"
            className="world-clock-reset-btn"
            onClick={() => setOffsetMinutes(0)}
          >
            {localize("回到现在", "Now")}
          </button>
        )}
      </div>

      {scrubberOpen && (
        <div className="world-clock-scrubber" role="region" aria-label={localize("时差推演滑块", "Time shift slider")}>
          <button
            type="button"
            aria-label={localize("减少 1 小时", "Minus 1 hour")}
            onClick={() => setOffsetMinutes((value) => Math.max(-720, value - 60))}
          >
            -1h
          </button>
          <input
            type="range"
            min={-720}
            max={720}
            step={30}
            value={offsetMinutes}
            aria-label={localize("调整偏移小时", "Adjust hour offset")}
            onChange={(event) => setOffsetMinutes(Number(event.target.value))}
          />
          <button
            type="button"
            aria-label={localize("增加 1 小时", "Plus 1 hour")}
            onClick={() => setOffsetMinutes((value) => Math.min(720, value + 60))}
          >
            +1h
          </button>
        </div>
      )}

      <div
        className={`world-clock-widget is-${preferences.worldClock.style}`}
        data-clock-count={clocks.length}
      >
        {clocks.map((clock) => {
          const time = new Intl.DateTimeFormat(locale, {
            timeZone: clock.zone,
            hour: "2-digit",
            minute: "2-digit",
            second: size === "large" && offsetMinutes === 0 ? "2-digit" : undefined,
            hour12,
          }).format(effectiveNow);
          const day = new Intl.DateTimeFormat(locale, {
            timeZone: clock.zone,
            weekday: "short",
            month: "numeric",
            day: "numeric",
          }).format(effectiveNow);
          const { hour: cityHour } = clockTimeParts(effectiveNow, clock.zone);
          const isDaytime = cityHour >= 6 && cityHour < 18;
          const relativeLabel = showRelative
            ? formatTimezoneRelativeLabel(effectiveNow, clock.zone, localZone, locale)
            : undefined;
          const angles = clockHandAngles(effectiveNow, clock.zone);
          const isCopied = copiedId === clock.id;
          return (
            <button
              type="button"
              key={clock.id}
              className={`world-clock-card ${isDaytime ? "is-day" : "is-night"}${isCopied ? " is-copied" : ""}`}
              onClick={() => copyClockTime(clock, time, day)}
              title={localize("点击复制该城市时间", "Click to copy city time")}
            >
              <div className="world-clock-card-head">
                <span className="world-clock-city">
                  <b>{clock.flag}</b>
                  <em>{localize(clock.city, clock.cityEn)}</em>
                </span>
                {showRelative && (
                  <span className="world-clock-phase" aria-hidden="true">
                    {isDaytime ? <Sun size={12} weight="fill" /> : <MoonStars size={12} weight="fill" />}
                  </span>
                )}
              </div>
              {preferences.worldClock.style === "analog" ? (
                <div className="world-clock-analog-body">
                  <span className="analog-clock" aria-label={time}>
                    <i className="analog-hour" style={{ transform: `rotate(${angles.hour}deg)` }} />
                    <i className="analog-minute" style={{ transform: `rotate(${angles.minute}deg)` }} />
                    <i className="analog-second" style={{ transform: `rotate(${angles.second}deg)` }} />
                  </span>
                  <strong className="world-clock-analog-digital">{time}</strong>
                </div>
              ) : (
                <strong className="world-clock-time">{time}</strong>
              )}
              {(preferences.worldClock.showDate || relativeLabel || isCopied) && (
                <small className="world-clock-meta">
                  {isCopied ? (
                    <span className="world-clock-copied">
                      <Check size={11} weight="bold" /> {localize("已复制", "Copied")}
                    </span>
                  ) : (
                    <>
                      {relativeLabel && <span className="world-clock-offset">{relativeLabel}</span>}
                      {preferences.worldClock.showDate && <span>{day}</span>}
                    </>
                  )}
                </small>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CurrencyWidget({
  size,
  preferences,
  onPreferencesChange,
  preview = false,
}: {
  size: WidgetSize;
  preferences: WidgetPreferences;
  onPreferencesChange(next: WidgetPreferences): void;
  preview?: boolean;
}) {
  const { locale, t, localize } = useI18n();
  const [base, setBase] = useState<WidgetCurrencyCode>(preferences.currency.base);
  const [amount, setAmount] = useState(() => String(preferences.currency.defaultAmount ?? 100));
  const [activeEdit, setActiveEdit] = useState<{ code: WidgetCurrencyCode; raw: string }>();
  const [rates, setRates] = useState<CurrencyRate[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [copiedCode, setCopiedCode] = useState<WidgetCurrencyCode>();
  const quotes = useMemo(() => {
    const next = preferences.currency.quotes.filter((quote) => quote !== base);
    if (next.length === 0 && preferences.currency.base !== base) {
      next.push(preferences.currency.base);
    }
    return next;
  }, [base, preferences.currency.base, preferences.currency.quotes]);

  useEffect(() => {
    setBase(preferences.currency.base);
    setActiveEdit(undefined);
  }, [preferences.currency.base]);

  useEffect(() => {
    setAmount(String(preferences.currency.defaultAmount ?? 100));
    setActiveEdit(undefined);
  }, [preferences.currency.defaultAmount]);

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
      setLoading(false);
      setRates(buildPreviewCurrencyRates(base, quotes));
      return;
    }
    let active = true;
    setError("");
    setLoading(true);
    void loadCurrencyRates(base, quotes, reload > 0, {
      provider: preferences.currency.provider,
      customEndpoint: preferences.currency.customEndpoint,
    })
      .then((value) => active && setRates(value))
      .catch((reason) => active && setError(readableError(reason, locale)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [base, quotes.join(","), preferences.currency.provider, preferences.currency.customEndpoint, preview, reload]);

  const baseInfo = WIDGET_CURRENCIES.find((item) => item.code === base);
  const numericAmount = Math.max(0, Number(amount) || 0);
  const effectiveSourceCode = activeEdit?.code ?? base;
  const effectiveSourceAmount = activeEdit
    ? Math.max(0, Number(activeEdit.raw) || 0)
    : numericAmount;
  const fractionDigits = size === "large" ? 4 : 2;

  function handleBaseAmountChange(raw: string) {
    const cleaned = sanitizeDecimalInput(raw);
    setActiveEdit(undefined);
    setAmount(cleaned);
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed) && parsed > 0 && parsed !== preferences.currency.defaultAmount) {
      onPreferencesChange({
        ...preferences,
        currency: { ...preferences.currency, defaultAmount: parsed },
      });
    }
  }

  function handleQuoteAmountChange(quote: WidgetCurrencyCode, raw: string) {
    const cleaned = sanitizeDecimalInput(raw);
    setActiveEdit({ code: quote, raw: cleaned });
    const parsed = Math.max(0, Number(cleaned) || 0);
    const convertedBase = convertWithRateMatrix(parsed, quote, base, base, rates);
    if (convertedBase !== undefined) {
      setAmount(formatEditableNumber(convertedBase, fractionDigits));
    }
  }

  function swapToBase(targetCode: WidgetCurrencyCode) {
    if (targetCode === base) return;
    const nextQuotes = [base, ...quotes.filter((code) => code !== targetCode)];
    const currentValueInTarget = convertWithRateMatrix(
      effectiveSourceAmount,
      effectiveSourceCode,
      targetCode,
      base,
      rates,
    );
    const nextRates: CurrencyRate[] = nextQuotes
      .map((quote) => {
        const rate = convertWithRateMatrix(1, targetCode, quote, base, rates);
        if (rate === undefined) return undefined;
        return {
          base: targetCode,
          quote,
          rate,
          date: rates[0]?.date ?? "",
        };
      })
      .filter((item): item is CurrencyRate => Boolean(item));
    if (nextRates.length > 0) setRates(nextRates);
    setBase(targetCode);
    setActiveEdit(undefined);
    if (currentValueInTarget !== undefined && currentValueInTarget > 0) {
      setAmount(formatEditableNumber(currentValueInTarget, fractionDigits));
    }
    onPreferencesChange({
      ...preferences,
      currency: {
        ...preferences.currency,
        base: targetCode,
        quotes: nextQuotes,
      },
      currencyBase: targetCode,
      currencyQuote: nextQuotes[0] ?? base,
    });
  }

  function copyValue(code: WidgetCurrencyCode, formatted: string) {
    void navigator.clipboard?.writeText(formatted).catch(() => undefined);
    setCopiedCode(code);
    window.setTimeout(() => {
      setCopiedCode((current) => (current === code ? undefined : current));
    }, 1200);
  }

  const baseDisplayValue =
    activeEdit && activeEdit.code !== base
      ? (() => {
          const val = convertWithRateMatrix(effectiveSourceAmount, effectiveSourceCode, base, base, rates);
          return val !== undefined ? formatEditableNumber(val, fractionDigits) : amount;
        })()
      : amount;

  const quickPresets = [
    { label: "1", value: "1" },
    { label: "100", value: "100" },
    { label: "1k", value: "1000" },
    { label: locale === "zh-CN" || locale === "zh-TW" ? "1万" : "10k", value: "10000" },
  ];

  return (
    <div className="currency-widget widget-body">
      <div className="currency-row">
        <span className="currency-base-symbol" aria-hidden="true">
          {baseInfo?.symbol ?? base}
        </span>
        <input
          aria-label={t("换算金额")}
          inputMode="decimal"
          value={baseDisplayValue}
          onChange={(event) => handleBaseAmountChange(event.target.value)}
        />
        <select
          aria-label={t("源货币")}
          value={base}
          onChange={(event) => {
            const nextBase = event.target.value as WidgetCurrencyCode;
            const nextQuotes = preferences.currency.quotes.filter((quote) => quote !== nextBase);
            if (nextQuotes.length === 0) nextQuotes.push(nextBase === "USD" ? "CNY" : "USD");
            setBase(nextBase);
            setActiveEdit(undefined);
            onPreferencesChange({
              ...preferences,
              currency: { ...preferences.currency, base: nextBase, quotes: nextQuotes },
              currencyBase: nextBase,
              currencyQuote: nextQuotes[0]!,
            });
          }}
        >
          {WIDGET_CURRENCIES.map((currency) => (
            <option key={currency.code} value={currency.code}>
              {currency.code} · {localize(currency.label, currency.labelEn)}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={`widget-mini-refresh${loading ? " is-spinning" : ""}`}
          onClick={() => void authorizeAndReload()}
          aria-label={localize("刷新汇率", "Refresh exchange rates")}
          title={localize("刷新汇率", "Refresh exchange rates")}
        >
          <ArrowClockwise size={13} />
        </button>
      </div>

      <div className="currency-presets" role="group" aria-label={localize("快捷金额", "Quick amounts")}>
        {quickPresets.map((preset) => (
          <button
            key={preset.value}
            type="button"
            className={baseDisplayValue === preset.value ? "is-active" : ""}
            onClick={() => handleBaseAmountChange(preset.value)}
          >
            {preset.label}
          </button>
        ))}
        <span className="currency-date-tag">
          {rates[0]?.date ?? (loading ? t("加载中") : "")}
        </span>
      </div>

      <div className="currency-results" aria-label={t("目标货币")}>
        {quotes.map((quote) => {
          const quoteInfo = WIDGET_CURRENCIES.find((item) => item.code === quote);
          const rate = rates.find((item) => item.quote === quote);
          const computed = convertWithRateMatrix(
            effectiveSourceAmount,
            effectiveSourceCode,
            quote,
            base,
            rates,
          );
          const isEditingThis = activeEdit?.code === quote;
          const displayInputValue = isEditingThis
            ? activeEdit.raw
            : computed !== undefined
              ? formatEditableNumber(computed, fractionDigits)
              : "";
          const formattedCopy = computed !== undefined
            ? computed.toLocaleString(locale, { maximumFractionDigits: fractionDigits })
            : "";
          const rateHint = rate
            ? rate.rate < 0.5 && rate.rate > 0
              ? `1 ${quote} = ${(1 / rate.rate).toFixed(4)} ${base}`
              : `1 ${base} = ${rate.rate.toFixed(4)} ${quote}`
            : undefined;
          return (
            <div
              className={`currency-result${isEditingThis ? " is-editing" : ""}`}
              key={quote}
            >
              <div className="currency-result-head">
                <span className="currency-code-pill">
                  <b>{quoteInfo?.symbol ?? ""}</b>
                  <span>{quote}</span>
                  <em>{quoteInfo ? localize(quoteInfo.label, quoteInfo.labelEn) : ""}</em>
                </span>
                <div className="currency-result-actions">
                  <button
                    type="button"
                    aria-label={`${localize("设为主币种", "Set as base")} ${quote}`}
                    title={localize("互换为主币种", "Swap as base currency")}
                    onClick={() => swapToBase(quote)}
                  >
                    <ArrowsLeftRight size={12} />
                  </button>
                  <button
                    type="button"
                    aria-label={`${localize("复制", "Copy")} ${quote}`}
                    title={localize("复制换算结果", "Copy converted amount")}
                    disabled={!formattedCopy}
                    onClick={() => copyValue(quote, formattedCopy)}
                  >
                    {copiedCode === quote ? <Check size={12} weight="bold" /> : <Copy size={12} />}
                  </button>
                </div>
              </div>
              <input
                className="currency-result-input"
                aria-label={`${quote} ${localize("换算结果", "converted amount")}`}
                inputMode="decimal"
                placeholder="—"
                value={displayInputValue}
                onChange={(event) => handleQuoteAmountChange(quote, event.target.value)}
              />
              {rateHint && <small>{rateHint}</small>}
            </div>
          );
        })}
      </div>

      {error && (
        <button className="widget-inline-error" onClick={() => void authorizeAndReload()}>
          <ArrowClockwise size={13} /> {error}
        </button>
      )}
    </div>
  );
}

function HotSearchWidget({
  size,
  preferences,
  onPreferencesChange,
  onOpen,
  preview = false,
  previewScenario = "normal",
}: {
  size: WidgetSize;
  preferences: WidgetPreferences;
  onPreferencesChange(next: WidgetPreferences): void;
  onOpen(url: string): void;
  preview?: boolean;
  previewScenario?: WidgetPreviewScenario;
}) {
  const { locale, t, localize } = useI18n();
  const [platform, setPlatform] = useState<HotSearchPlatform>(preferences.hotSearch.defaultPlatform);
  const [groupFilter, setGroupFilter] = useState<"all" | "china" | "global" | "seo">("all");
  const [keyword, setKeyword] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const previousDefaultPlatform = useRef(preferences.hotSearch.defaultPlatform);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [feed, setFeed] = useState<HotSearchFeed>(() =>
    peekCachedHotSearchFeed(preferences.hotSearch.defaultPlatform, preferences.hotSearch.itemLimit, {
      googleTrendsGeo: preferences.hotSearch.googleTrendsGeo,
    }) as HotSearchFeed,
  );
  const [loading, setLoading] = useState(false);
  const [needsPermission, setNeedsPermission] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const enabledPlatforms = useMemo(
    () => HOT_SEARCH_PLATFORMS.filter(({ id }) => preferences.hotSearch.platforms.includes(id)),
    [preferences.hotSearch.platforms],
  );
  const availableGroups = useMemo(
    () => [...new Set(enabledPlatforms.map((item) => item.group))],
    [enabledPlatforms],
  );
  const visiblePlatforms = useMemo(
    () =>
      groupFilter === "all"
        ? enabledPlatforms
        : enabledPlatforms.filter((item) => item.group === groupFilter),
    [enabledPlatforms, groupFilter],
  );

  useEffect(() => {
    const defaultChanged = previousDefaultPlatform.current !== preferences.hotSearch.defaultPlatform;
    previousDefaultPlatform.current = preferences.hotSearch.defaultPlatform;
    setPlatform((current) => (
      defaultChanged || !preferences.hotSearch.platforms.includes(current)
        ? preferences.hotSearch.defaultPlatform
        : current
    ));
  }, [preferences.hotSearch.defaultPlatform, preferences.hotSearch.platforms]);

  useEffect(() => {
    if (groupFilter !== "all" && !availableGroups.includes(groupFilter)) {
      setGroupFilter("all");
    }
  }, [availableGroups, groupFilter]);

  async function selectPlatform(next: HotSearchPlatform) {
    const urls = hotSearchServiceUrls(next);
    const permitted = await hasHostPermission(urls[0]!);
    if (!permitted && !(await requestHostPermissions(urls))) {
      setNeedsPermission(true);
      setError(t("未获得该榜单服务域名授权"));
      return;
    }
    setNeedsPermission(false);
    setError("");
    setPlatform(next);
    if (next === platform) setReload((value) => value + 1);
  }

  async function authorizeAllEnabled() {
    const urls = allHotSearchServiceUrls(preferences.hotSearch.platforms);
    if (!(await requestHostPermissions(urls))) {
      setError(t("未获得该榜单服务域名授权"));
      return;
    }
    setNeedsPermission(false);
    setError("");
    setReload((value) => value + 1);
  }

  async function authorizeCurrentAndReload() {
    if (!(await requestHostPermissions(hotSearchServiceUrls(platform)))) {
      setError(t("未获得该榜单服务域名授权"));
      return;
    }
    setNeedsPermission(false);
    setError("");
    setReload((value) => value + 1);
  }

  useEffect(() => {
    if (preview && previewScenario !== "normal") {
      setNeedsPermission(false);
      setLoading(false);
      setFeed(buildPreviewHotSearchFeed(platform, preferences.hotSearch.itemLimit, locale));
      setError("");
      return;
    }
    let active = true;
    const cached = peekCachedHotSearchFeed(platform, preferences.hotSearch.itemLimit, {
      googleTrendsGeo: preferences.hotSearch.googleTrendsGeo,
    });
    if (cached) {
      setFeed(cached);
    } else {
      setFeed(undefined as unknown as HotSearchFeed);
    }
    setError("");
    setLoading(true);

    void (async () => {
      const targetUrl = hotSearchServiceUrls(platform)[0]!;
      const permitted = await hasHostPermission(targetUrl);
      if (!active) return;
      if (!permitted && !cached) {
        setNeedsPermission(true);
        setLoading(false);
        return;
      }
      setNeedsPermission(false);
      try {
        const value = await loadHotSearchFeed(platform, reload > 0, preferences.hotSearch.itemLimit, {
          googleTrendsGeo: preferences.hotSearch.googleTrendsGeo,
        });
        if (active) {
          setFeed(value);
          setError("");
        }
      } catch (reason) {
        if (active) {
          if (!permitted) setNeedsPermission(true);
          else setError(readableError(reason, locale));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => { active = false; };
  }, [platform, preferences.hotSearch.googleTrendsGeo, preferences.hotSearch.itemLimit, locale, preview, previewScenario, reload]);

  function handleGroupSwitch(nextGroup: "all" | "china" | "global" | "seo") {
    setGroupFilter(nextGroup);
    if (nextGroup !== "all") {
      const firstInGroup = enabledPlatforms.find((item) => item.group === nextGroup);
      if (firstInGroup && firstInGroup.group !== enabledPlatforms.find((item) => item.id === platform)?.group) {
        setPlatform(firstInGroup.id);
      }
    }
  }

  function scrollPlatforms(delta: number) {
    tabsRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  }

  const normalizedKeyword = keyword.trim().toLowerCase();
  const visibleItems = useMemo(() => {
    const items = feed?.items ?? [];
    if (!normalizedKeyword) return items;
    return items.filter((item) => item.title.toLowerCase().includes(normalizedKeyword));
  }, [feed?.items, normalizedKeyword]);

  const freshnessText = feed?.updatedAt ? formatFreshness(feed.updatedAt, locale) : "";

  return (
    <div className={`hot-search-widget widget-body is-${size}`}>
      <div className="hot-search-controls">
        {availableGroups.length > 1 && (
          <div className="hot-group-filters" role="group" aria-label={localize("榜单分组", "Feed categories")}>
            {(
              [
                ["all", "全部", "All"],
                ["china", "国内", "China"],
                ["global", "全球", "Global"],
                ["seo", "SEO", "SEO"],
              ] as const
            )
              .filter(([id]) => id === "all" || availableGroups.includes(id))
              .map(([id, zh, en]) => (
                <button
                  key={id}
                  type="button"
                  className={groupFilter === id ? "is-active" : ""}
                  aria-pressed={groupFilter === id}
                  onClick={() => handleGroupSwitch(id)}
                >
                  {localize(zh, en)}
                </button>
              ))}
          </div>
        )}
        <div className="hot-search-meta-actions">
          {platform === "google-trends" && (
            <select
              className="hot-geo-select"
              aria-label={localize("Google Trends 地区", "Google Trends region")}
              value={preferences.hotSearch.googleTrendsGeo}
              onChange={(event) =>
                onPreferencesChange({
                  ...preferences,
                  hotSearch: {
                    ...preferences.hotSearch,
                    googleTrendsGeo: event.target.value as WidgetGoogleTrendsGeo,
                  },
                })
              }
            >
              {GOOGLE_TRENDS_REGIONS.map((region) => (
                <option key={region.code} value={region.code}>
                  {region.code} · {localize(region.label, region.labelEn)}
                </option>
              ))}
            </select>
          )}
          {freshnessText && <small className="hot-freshness">{freshnessText}</small>}
          {feed && feed.items.length > 8 && (
            <button
              type="button"
              className={`widget-mini-refresh${filterOpen ? " is-active" : ""}`}
              onClick={() => {
                setFilterOpen((open) => {
                  if (open) setKeyword("");
                  return !open;
                });
              }}
              aria-label={localize("筛选榜单关键词", "Filter trending items")}
              title={localize("筛选关键词", "Filter keywords")}
            >
              <MagnifyingGlass size={13} />
            </button>
          )}
          <button
            type="button"
            className={`widget-mini-refresh${loading ? " is-spinning" : ""}`}
            onClick={() => void authorizeCurrentAndReload()}
            aria-label={localize("刷新当前榜单", "Refresh trending list")}
            title={localize("刷新当前榜单", "Refresh trending list")}
          >
            <ArrowClockwise size={13} />
          </button>
        </div>
      </div>

      <div className="hot-platforms-bar">
        {visiblePlatforms.length > 4 && (
          <button
            type="button"
            className="hot-platforms-nav"
            aria-label={localize("向左滚动平台", "Scroll platforms left")}
            onClick={() => scrollPlatforms(-140)}
          >
            <CaretLeft size={12} />
          </button>
        )}
        <div
          ref={tabsRef}
          className="hot-platforms"
          role="group"
          aria-label={localize("热搜平台", "Trending platforms")}
          onWheel={(event) => {
            if (!tabsRef.current) return;
            if (Math.abs(event.deltaY) > Math.abs(event.deltaX) && tabsRef.current.scrollWidth > tabsRef.current.clientWidth) {
              event.preventDefault();
              event.stopPropagation();
              tabsRef.current.scrollLeft += event.deltaY;
            }
          }}
        >
          {visiblePlatforms.map((item) => (
            <button
              type="button"
              key={item.id}
              className={platform === item.id ? "is-active" : ""}
              aria-pressed={platform === item.id}
              title={localize(item.label, item.labelEn)}
              onClick={() => void selectPlatform(item.id)}
            >
              {localize(item.shortLabel, item.shortLabelEn)}
            </button>
          ))}
        </div>
        {visiblePlatforms.length > 4 && (
          <button
            type="button"
            className="hot-platforms-nav"
            aria-label={localize("向右滚动平台", "Scroll platforms right")}
            onClick={() => scrollPlatforms(140)}
          >
            <CaretRight size={12} />
          </button>
        )}
      </div>

      {filterOpen && (
        <div className="hot-filter-row">
          <MagnifyingGlass size={12} />
          <input
            aria-label={localize("输入关键词过滤热搜", "Filter trending list by keyword")}
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder={localize("输入关键词筛选…", "Filter by keyword…")}
          />
          {keyword && (
            <button type="button" onClick={() => setKeyword("")} aria-label={localize("清空筛选", "Clear filter")}>
              <X size={11} />
            </button>
          )}
        </div>
      )}

      {needsPermission && !feed ? (
        <div className="hot-permission-card">
          <ShieldCheck size={22} weight="duotone" />
          <strong>{localize("需要授权公开榜单域名", "Permission needed for public feeds")}</strong>
          <span>
            {localize(
              "按需授权后即可秒切全部已启用热搜平台，不携带任何登录 Cookie。",
              "Grant access once to switch smoothly across enabled public feeds with no cookies.",
            )}
          </span>
          <div className="hot-permission-actions">
            <button type="button" className="hot-permission-primary" onClick={() => void authorizeAllEnabled()}>
              {localize("一键授权全部已启用榜单", "Allow all enabled feeds")}
            </button>
            <button type="button" className="hot-permission-secondary" onClick={() => void authorizeCurrentAndReload()}>
              {localize("仅授权当前榜单", "Allow current only")}
            </button>
          </div>
        </div>
      ) : error && !feed ? (
        <WidgetError message={error} onRetry={authorizeCurrentAndReload} />
      ) : !feed ? (
        <WidgetLoading label={t("正在读取榜单…")} />
      ) : (
        <ol className="hot-search-list" aria-label={localize("热搜榜单", "Trending list")} onWheel={(event) => event.stopPropagation()}>
          {visibleItems.length === 0 ? (
            <li className="hot-search-empty">
              {localize("没有匹配该关键词的条目", "No items match this filter")}
            </li>
          ) : (
            visibleItems.map((item, index) => (
              <li key={item.id}>
                <button type="button" onClick={() => onOpen(item.url)} title={item.title}>
                  <b>{index + 1}</b>
                  <span>{item.title}</span>
                  {item.metric && <small>{item.metric}</small>}
                </button>
              </li>
            ))
          )}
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

function clockTimeParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  }).formatToParts(date);
  const numberPart = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  return {
    year: numberPart("year"),
    month: numberPart("month"),
    day: numberPart("day"),
    hour: numberPart("hour"),
    minute: numberPart("minute"),
    second: numberPart("second"),
  };
}

function clockHandAngles(date: Date, timeZone: string) {
  const { hour, minute, second } = clockTimeParts(date, timeZone);
  return {
    hour: (hour % 12) * 30 + minute * 0.5,
    minute: minute * 6 + second * 0.1,
    second: second * 6,
  };
}

function formatHoursDelta(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}h` : `${rounded.toFixed(1)}h`;
}

function formatTimezoneRelativeLabel(
  date: Date,
  targetZone: string,
  localZone: string,
  locale: AppLocale,
): string {
  const local = clockTimeParts(date, localZone);
  const target = clockTimeParts(date, targetZone);
  const localWall = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute);
  const targetWall = Date.UTC(target.year, target.month - 1, target.day, target.hour, target.minute);
  const diffHours = Math.round(((targetWall - localWall) / 3_600_000) * 2) / 2;
  const localDay = Date.UTC(local.year, local.month - 1, local.day);
  const targetDay = Date.UTC(target.year, target.month - 1, target.day);
  const dayDelta = Math.round((targetDay - localDay) / 86_400_000);
  const isZh = locale === "zh-CN" || locale === "zh-TW";
  if (diffHours === 0) {
    return locale === "zh-CN"
      ? "本地"
      : locale === "zh-TW"
        ? "本地"
        : locale === "ja"
          ? "現地"
          : locale === "ko"
            ? "현지"
            : "Local";
  }
  const offsetStr = `${diffHours > 0 ? "+" : ""}${formatHoursDelta(diffHours)}`;
  if (dayDelta < 0) {
    const prefix = isZh ? "昨天" : locale === "ja" ? "昨日" : locale === "ko" ? "어제" : "Yest";
    return `${prefix} ${offsetStr}`;
  }
  if (dayDelta > 0) {
    const prefix = isZh ? "明天" : locale === "ja" ? "明日" : locale === "ko" ? "내일" : "Tmrw";
    return `${prefix} ${offsetStr}`;
  }
  return offsetStr;
}

function sanitizeDecimalInput(value: string): string {
  const stripped = value.replace(/[^\d.]/g, "");
  const [integer = "", ...rest] = stripped.split(".");
  return rest.length > 0 ? `${integer}.${rest.join("")}` : integer;
}

function formatEditableNumber(value: number, maxDecimals: number): string {
  if (!Number.isFinite(value)) return "";
  const fixed = Number(value.toFixed(maxDecimals));
  return String(fixed);
}

function formatFreshness(timestamp: number, locale: AppLocale): string {
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) {
    return locale === "zh-CN"
      ? "刚刚"
      : locale === "zh-TW"
        ? "剛剛"
        : locale === "ja"
          ? "たった今"
          : locale === "ko"
            ? "방금"
            : "Now";
  }
  if (minutes < 60) {
    return locale === "zh-CN" || locale === "zh-TW" ? `${minutes}m前` : `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  return locale === "zh-CN" || locale === "zh-TW" ? `${hours}h前` : `${hours}h`;
}

function weatherToneClass(code: number): string {
  if (code === 0) return "is-clear";
  if (code <= 3) return "is-cloudy";
  if (code <= 48) return "is-fog";
  if (code <= 67 || (code >= 80 && code <= 82)) return "is-rain";
  if (code <= 77 || (code >= 85 && code <= 86)) return "is-snow";
  return "is-storm";
}

function WeatherGlyph({ code, size = 24 }: { code: number; size?: number }) {
  const props = { size, weight: "duotone" as const };
  if (code === 0) return <Sun {...props} />;
  if (code <= 2) return <CloudSun {...props} />;
  if (code === 3) return <Cloud {...props} />;
  if (code <= 48) return <CloudFog {...props} />;
  if (code <= 67 || (code >= 80 && code <= 82)) return <CloudRain {...props} />;
  if (code <= 77 || (code >= 85 && code <= 86)) return <CloudSnow {...props} />;
  return <CloudLightning {...props} />;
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
