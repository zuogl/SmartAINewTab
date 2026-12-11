import {
  ArrowDown,
  ArrowUp,
  ArrowsOut,
  CheckCircle,
  GearSix,
  Info,
  Layout,
  SquaresFour,
} from "@phosphor-icons/react";
import { useState } from "react";
import type {
  WidgetId,
  WidgetPreferences,
  WidgetSize,
} from "@/domain/types";
import {
  computeBalancedWidgetSizes,
  DEFAULT_WIDGET_PREFERENCES,
  MAX_ACTIVE_WIDGETS,
  MIN_ACTIVE_WIDGETS,
  WIDGET_DEFINITIONS,
  normalizeWidgetPreferences,
} from "@/domain/widgets";
import { WidgetIcon } from "./WidgetIcon";
import { useI18n } from "@/i18n";

export function WidgetSettings({
  value,
  onChange,
  onConfigureWidget = () => undefined,
}: {
  value: WidgetPreferences;
  onChange(next: WidgetPreferences): void;
  onConfigureWidget?(id: WidgetId): void;
}) {
  const { t, localize } = useI18n();
  const [message, setMessage] = useState("");
  const active = new Set(value.activeIds);

  function toggleWidget(id: WidgetId) {
    if (active.has(id)) {
      if (value.activeIds.length <= MIN_ACTIVE_WIDGETS) {
        setMessage(
          t("开启小部件时至少保留 {count} 个", {
            count: MIN_ACTIVE_WIDGETS,
          }),
        );
        return;
      }
      onChange({ ...value, activeIds: value.activeIds.filter((item) => item !== id) });
      setMessage(t("已从首屏移除"));
      return;
    }
    if (value.activeIds.length >= MAX_ACTIVE_WIDGETS) {
      setMessage(
        t("首屏最多展示 {count} 个小部件", {
          count: MAX_ACTIVE_WIDGETS,
        }),
      );
      return;
    }
    onChange({ ...value, activeIds: [...value.activeIds, id] });
    setMessage(t("已加入首屏，将根据空间自动调整尺寸"));
  }

  function moveWidget(id: WidgetId, direction: -1 | 1) {
    const index = value.activeIds.indexOf(id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= value.activeIds.length) return;
    const activeIds = [...value.activeIds];
    [activeIds[index], activeIds[target]] = [activeIds[target]!, activeIds[index]!];
    onChange({ ...value, activeIds });
  }

  function setWidgetSize(id: WidgetId, size: WidgetSize) {
    onChange({ ...value, sizes: { ...value.sizes, [id]: size } });
    setMessage(localize("组件尺寸已更新", "Widget size updated"));
  }

  return (
    <section className="settings-section widget-settings">
      <div className="widget-settings-hero">
        <span><SquaresFour size={26} weight="duotone" /></span>
        <div>
          <strong>{t("首页小部件")}</strong>
          <small>
            {localize(
              "在首页直接拖拽排序、调整尺寸；每个小部件都保留自己的数据与显示设置",
              "Drag to reorder and resize on the dashboard. Every widget keeps its own data and display settings.",
            )}
          </small>
        </div>
        <label className="switch-row">
          <span>{value.enabled ? t("已显示") : t("已隐藏")}</span>
          <input
            type="checkbox"
            checked={value.enabled}
            onChange={(event) => onChange({ ...value, enabled: event.target.checked })}
          />
        </label>
      </div>

      <div className="widget-selection-summary">
        <div>
          <strong>{value.activeIds.length}</strong>
          <span>{t("首屏小部件")}</span>
        </div>
        <p>
            {localize(
              "允许 2–6 个。尺寸由每个小部件独立保存，布局会在不同屏幕宽度下自动换行。",
              "Choose 2–6. Each widget keeps its own size and the grid wraps responsively.",
            )}
        </p>
        <div className="widget-selection-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => {
              const balanced = computeBalancedWidgetSizes(value.activeIds);
              onChange({ ...value, sizes: { ...value.sizes, ...balanced } });
              setMessage(localize("已按当前小部件数量自动均衡排版", "Balanced widget sizes to fill rows cleanly"));
            }}
          >
            <Layout size={15} /> {localize("均衡排版", "Auto-fit")}
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => {
              onChange(normalizeWidgetPreferences(DEFAULT_WIDGET_PREFERENCES));
              setMessage(t("已恢复默认的 6 个小部件"));
            }}
          >
            {t("恢复默认")}
          </button>
        </div>
      </div>

      <div className="widget-library-heading">
        <div>
          <strong>{t("全部小部件")}</strong>
          <span>{localize("启用、排序、调整尺寸；齿轮会直接打开该小部件的设置弹窗", "Enable, order, and resize. The gear opens that widget's settings directly.")}</span>
        </div>
        {message && <small role="status">{message}</small>}
      </div>

      <div className="widget-library-grid" aria-label={t("全部小部件")}>
        {WIDGET_DEFINITIONS.map((widget) => {
          const isActive = active.has(widget.id);
          const order = value.activeIds.indexOf(widget.id);
          return (
            <article
              key={widget.id}
              className={isActive ? "is-active" : ""}
            >
              <button
                type="button"
                className="widget-library-toggle"
                aria-pressed={isActive}
                onClick={() => toggleWidget(widget.id)}
              >
                <span className="widget-library-icon"><WidgetIcon id={widget.id} size={23} /></span>
                <span className="widget-library-copy">
                  <strong>
                    {localize(widget.title, widget.titleEn)}
                  </strong>
                  <small>
                    {localize(widget.description, widget.descriptionEn)}
                  </small>
                </span>
                <span className={`widget-source widget-source-${widget.dataSource}`}>
                  {widget.dataSource === "remote"
                    ? t("联网")
                    : widget.dataSource === "mixed"
                      ? t("混合")
                      : t("本地")}
                </span>
                {isActive && <CheckCircle className="widget-library-check" size={19} weight="fill" />}
              </button>
              {isActive && (
                <div className="widget-order-controls">
                  <span>
                    {t("第 {position} 位", { position: order + 1 })}
                  </span>
                  <button type="button" aria-label={`↑ ${localize(widget.title, widget.titleEn)}`} disabled={order === 0} onClick={() => moveWidget(widget.id, -1)}><ArrowUp size={14} /></button>
                  <button type="button" aria-label={`↓ ${localize(widget.title, widget.titleEn)}`} disabled={order === value.activeIds.length - 1} onClick={() => moveWidget(widget.id, 1)}><ArrowDown size={14} /></button>
                  <span className="widget-size-control" aria-label={localize("组件尺寸", "Widget size")}>
                    <ArrowsOut size={14} />
                    {(["compact", "medium", "large"] as const).map((size) => (
                      <button
                        type="button"
                        key={size}
                        className={value.sizes[widget.id] === size ? "is-active" : ""}
                        aria-pressed={value.sizes[widget.id] === size}
                        onClick={() => setWidgetSize(widget.id, size)}
                      >
                        {size === "compact"
                          ? localize("小", "S")
                          : size === "medium"
                            ? localize("中", "M")
                            : localize("大", "L")}
                      </button>
                    ))}
                  </span>
                  <button
                    type="button"
                    aria-label={`${localize("设置", "Configure")} ${localize(widget.title, widget.titleEn)}`}
                    onClick={() => onConfigureWidget(widget.id)}
                  >
                    <GearSix size={14} />
                  </button>
                </div>
              )}
              {!isActive && (
                <div className="widget-order-controls widget-inactive-controls">
                  <span>{localize("可先设置，再加入首页", "Configure before adding to the dashboard")}</span>
                  <button
                    type="button"
                    aria-label={`${localize("设置", "Configure")} ${localize(widget.title, widget.titleEn)}`}
                    onClick={() => onConfigureWidget(widget.id)}
                  >
                    <GearSix size={14} />
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className="privacy-note widget-privacy-note">
        <Info size={17} />
        <span>
          {localize(
            "天气只发送所选或自定义坐标，汇率只发送币种代码，热搜只请求公开榜单；不会发送书签、搜索记录或 Cookie。自定义接口由你选择并需要单独授权，联网失败时优先使用最近一次缓存。",
            "Weather sends only the selected coordinates, currency sends only currency codes, and trends use public feeds. Bookmarks, searches, and cookies are never sent. Custom endpoints require separate permission and cached data is used when available.",
          )}
        </span>
      </div>
    </section>
  );
}
