import {
  ArrowDown,
  ArrowUp,
  MagnifyingGlass,
  PushPin,
  ShieldCheck,
  X,
} from "@phosphor-icons/react";
import { useState, type FormEvent, type ReactNode } from "react";
import type {
  WidgetCurrencyCode,
  WidgetGoogleTrendsGeo,
  WidgetHolidayRegion,
  WidgetHotSearchPlatform,
  WidgetId,
  WidgetPreferences,
  WidgetWeatherLocationId,
  WidgetWeatherSavedCity,
  WidgetWorldClockId,
} from "@/domain/types";
import {
  GOOGLE_TRENDS_REGIONS,
  HOT_SEARCH_PLATFORMS,
  WEATHER_LOCATIONS,
  WIDGET_CURRENCIES,
  WORLD_CLOCKS,
} from "@/domain/widgets";
import {
  allHotSearchServiceUrls,
  searchWeatherLocations,
  WEATHER_GEOCODING_URL,
  type GeocodedWeatherLocation,
} from "@/services/widgetData";
import { requestHostPermissions } from "@/services/hostPermissions";
import { useI18n } from "@/i18n";

export function WidgetConfiguration({
  id,
  value,
  onChange,
}: {
  id: WidgetId;
  value: WidgetPreferences;
  onChange(next: WidgetPreferences): void;
}) {
  const { locale, localize } = useI18n();
  const selectLabel = (source: string, english: string) => localize(source, english);
  const [weatherQuery, setWeatherQuery] = useState("");
  const [weatherResults, setWeatherResults] = useState<GeocodedWeatherLocation[]>([]);
  const [weatherSearching, setWeatherSearching] = useState(false);
  const [weatherSearchStatus, setWeatherSearchStatus] = useState("");
  const [clockFilter, setClockFilter] = useState("");
  const [currencyFilter, setCurrencyFilter] = useState("");
  const [hotAuthStatus, setHotAuthStatus] = useState("");

  if (id === "weather") {
    const updateWeather = (weather: WidgetPreferences["weather"]) =>
      onChange({ ...value, weather, weatherLocationId: weather.locationId });
    const pinnedCities = value.weather.pinnedCities ?? [];

    async function handleWeatherCitySearch(event: FormEvent) {
      event.preventDefault();
      const trimmed = weatherQuery.trim();
      if (!trimmed) return;
      setWeatherSearching(true);
      setWeatherSearchStatus("");
      try {
        const granted = await requestHostPermissions([WEATHER_GEOCODING_URL]);
        if (!granted) {
          setWeatherSearchStatus(selectLabel("未获得城市搜索域名授权", "City search permission was not granted"));
          return;
        }
        const results = await searchWeatherLocations(trimmed, locale);
        setWeatherResults(results);
        if (results.length === 0) {
          setWeatherSearchStatus(selectLabel("未找到匹配城市，可尝试英文名或手动填经纬度", "No matching cities found"));
        }
      } catch (reason) {
        setWeatherSearchStatus(reason instanceof Error ? reason.message : selectLabel("城市搜索失败", "City search failed"));
      } finally {
        setWeatherSearching(false);
      }
    }

    function selectGeocodedCity(item: GeocodedWeatherLocation, pinCity: boolean) {
      const countryText = [item.admin1, item.country].filter(Boolean).join(" · ");
      const saved: WidgetWeatherSavedCity = {
        id: item.id,
        label: item.name,
        labelEn: item.name,
        country: countryText,
        countryEn: countryText,
        latitude: item.latitude,
        longitude: item.longitude,
      };
      const nextPinned = pinCity
        ? [saved, ...pinnedCities.filter((city) => city.id !== saved.id)].slice(0, 5)
        : pinnedCities;
      updateWeather({
        ...value.weather,
        locationId: "custom",
        customLocation: {
          name: item.name,
          country: countryText,
          latitude: item.latitude,
          longitude: item.longitude,
        },
        pinnedCities: nextPinned,
      });
      setWeatherResults([]);
      setWeatherQuery("");
      setWeatherSearchStatus(selectLabel(`已切换到 ${item.name}`, `Switched to ${item.name}`));
    }

    return (
      <ConfigurationShell
        title={selectLabel("天气设置", "Weather settings")}
        description={selectLabel("支持按城市名直接搜索并收藏常用城市，首页卡片支持一键切换与 °C/°F 快切。", "Search any city by name, pin favorites for one-click switching, and configure units and forecast length.")}
      >
        <div className="widget-config-wide widget-config-search-block">
          <span>{selectLabel("搜索全球任意城市", "Search any city")}</span>
          <form className="widget-config-search-row" onSubmit={(event) => void handleWeatherCitySearch(event)}>
            <MagnifyingGlass size={14} />
            <input
              type="text"
              aria-label={selectLabel("搜索天气城市", "Search weather city")}
              value={weatherQuery}
              placeholder={selectLabel("输入城市名（如 杭州、成都、Tokyo、Austin）", "Enter a city name (e.g. Hangzhou, Tokyo, Austin)")}
              onChange={(event) => setWeatherQuery(event.target.value)}
            />
            <button type="submit" disabled={weatherSearching || !weatherQuery.trim()}>
              {weatherSearching ? "…" : selectLabel("搜索", "Search")}
            </button>
          </form>
          {weatherSearchStatus && <small>{weatherSearchStatus}</small>}
          {weatherResults.length > 0 && (
            <div className="widget-config-search-results">
              {weatherResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectGeocodedCity(item, true)}
                >
                  <strong>{item.name}</strong>
                  <span>{[item.admin1, item.country].filter(Boolean).join(" · ")}</span>
                  <PushPin size={13} />
                </button>
              ))}
            </div>
          )}
        </div>

        {pinnedCities.length > 0 && (
          <div className="widget-config-wide widget-config-pinned-list">
            <span>{selectLabel("首页快捷切换城市（最多 5 个）", "Pinned quick-switch cities (up to 5)")}</span>
            <div className="widget-config-chip-row">
              {pinnedCities.map((city) => (
                <span key={city.id} className="widget-config-chip">
                  <span>{localize(city.label, city.labelEn)}</span>
                  <button
                    type="button"
                    aria-label={`${selectLabel("移除", "Remove")} ${city.label}`}
                    onClick={() =>
                      updateWeather({
                        ...value.weather,
                        pinnedCities: pinnedCities.filter((item) => item.id !== city.id),
                      })
                    }
                  >
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        <label>
          <span>{selectLabel("城市或坐标", "City or coordinates")}</span>
          <select
            value={value.weather.locationId}
            onChange={(event) => updateWeather({
              ...value.weather,
              locationId: event.target.value as WidgetWeatherLocationId,
            })}
          >
            {WEATHER_LOCATIONS.map((location) => (
              <option key={location.id} value={location.id}>
                {localize(location.label, location.labelEn)}
                {location.country ? ` · ${localize(location.country, location.countryEn)}` : ""}
              </option>
            ))}
          </select>
        </label>
        {value.weather.locationId === "custom" && (
          <div className="widget-config-coordinate-grid">
            <label>
              <span>{selectLabel("城市名称", "City name")}</span>
              <input
                value={value.weather.customLocation.name}
                maxLength={60}
                onChange={(event) => updateWeather({
                  ...value.weather,
                  customLocation: { ...value.weather.customLocation, name: event.target.value },
                })}
              />
            </label>
            <label>
              <span>{selectLabel("国家或地区", "Country or region")}</span>
              <input
                value={value.weather.customLocation.country}
                maxLength={60}
                onChange={(event) => updateWeather({
                  ...value.weather,
                  customLocation: { ...value.weather.customLocation, country: event.target.value },
                })}
              />
            </label>
            <label>
              <span>{selectLabel("纬度", "Latitude")}</span>
              <input
                type="number"
                min={-90}
                max={90}
                step="0.0001"
                value={value.weather.customLocation.latitude}
                onChange={(event) => updateWeather({
                  ...value.weather,
                  customLocation: { ...value.weather.customLocation, latitude: Number(event.target.value) },
                })}
              />
            </label>
            <label>
              <span>{selectLabel("经度", "Longitude")}</span>
              <input
                type="number"
                min={-180}
                max={180}
                step="0.0001"
                value={value.weather.customLocation.longitude}
                onChange={(event) => updateWeather({
                  ...value.weather,
                  customLocation: { ...value.weather.customLocation, longitude: Number(event.target.value) },
                })}
              />
            </label>
          </div>
        )}
        <label>
          <span>{selectLabel("天气接口", "Weather provider")}</span>
          <select
            value={value.weather.provider}
            onChange={(event) => updateWeather({
              ...value.weather,
              provider: event.target.value as WidgetPreferences["weather"]["provider"],
            })}
          >
            <option value="open-meteo">Open-Meteo</option>
            <option value="custom">{selectLabel("自定义 JSON 接口", "Custom JSON endpoint")}</option>
          </select>
        </label>
        {value.weather.provider === "custom" && (
          <label className="widget-config-wide">
            <span>{selectLabel("自定义 Endpoint", "Custom endpoint")}</span>
            <input
              type="url"
              placeholder="https://weather.example.com/forecast"
              value={value.weather.customEndpoint}
              onChange={(event) => updateWeather({ ...value.weather, customEndpoint: event.target.value })}
            />
            <small>{selectLabel(
              "插件会追加 latitude、longitude、forecast_days 等查询参数；响应可使用 Open-Meteo 结构或规范化字段。",
              "The extension appends latitude, longitude, forecast_days, and related parameters. Responses may use Open-Meteo fields or the normalized contract.",
            )}</small>
          </label>
        )}
        <label>
          <span>{selectLabel("计量单位", "Units")}</span>
          <select
            value={value.weather.units}
            onChange={(event) => updateWeather({
              ...value.weather,
              units: event.target.value as WidgetPreferences["weather"]["units"],
            })}
          >
            <option value="metric">{selectLabel("公制（°C、km/h）", "Metric (°C, km/h)")}</option>
            <option value="imperial">{selectLabel("英制（°F、mph）", "Imperial (°F, mph)")}</option>
          </select>
        </label>
        <label>
          <span>{selectLabel("预报天数", "Forecast days")}</span>
          <select
            value={value.weather.forecastDays}
            onChange={(event) => updateWeather({
              ...value.weather,
              forecastDays: Number(event.target.value) as 0 | 3 | 7,
            })}
          >
            <option value={0}>{selectLabel("仅当前天气", "Current conditions only")}</option>
            <option value={3}>{selectLabel("未来 3 天", "Next 3 days")}</option>
            <option value={7}>{selectLabel("未来 7 天", "Next 7 days")}</option>
          </select>
        </label>
        <Toggle
          label={selectLabel("显示体感、湿度和风速", "Show feels-like, humidity, and wind")}
          checked={value.weather.showDetails}
          onChange={(checked) => updateWeather({ ...value.weather, showDetails: checked })}
        />
      </ConfigurationShell>
    );
  }

  if (id === "calendar") {
    const updateCalendar = (calendar: WidgetPreferences["calendar"]) => onChange({ ...value, calendar });
    const regions: Array<[WidgetHolidayRegion, string, string]> = [
      ["auto", "跟随界面语言", "Follow interface language"],
      ["CN", "中国", "China"],
      ["US", "美国", "United States"],
      ["JP", "日本", "Japan"],
      ["KR", "韩国", "South Korea"],
      ["GB", "英国", "United Kingdom"],
      ["none", "不标记节日", "Do not mark holidays"],
    ];
    return (
      <ConfigurationShell
        title={selectLabel("日历与待办设置", "Calendar & tasks settings")}
        description={selectLabel("围绕今天的计划、逾期事项和下一步行动配置首页；所有任务默认只保存在本地。", "Configure today, overdue work, and next actions. Tasks stay local by default.")}
      >
        <fieldset className="widget-config-section">
          <legend>{selectLabel("首页体验", "Dashboard experience")}</legend>
          <label>
            <span>{selectLabel("首页优先展示", "Primary view")}</span>
            <select value={value.calendar.view} onChange={(event) => updateCalendar({ ...value.calendar, view: event.target.value as WidgetPreferences["calendar"]["view"] })}>
              <option value="today">{selectLabel("今天议程", "Today plan")}</option>
              <option value="agenda">{selectLabel("全部待办", "All tasks")}</option>
              <option value="week">{selectLabel("周历", "Week")}</option>
              <option value="month">{selectLabel("月历", "Month")}</option>
            </select>
          </label>
          <label>
            <span>{selectLabel("任务排序", "Task order")}</span>
            <select value={value.calendar.taskSort} onChange={(event) => updateCalendar({ ...value.calendar, taskSort: event.target.value as WidgetPreferences["calendar"]["taskSort"] })}>
              <option value="priority-time">{selectLabel("优先级 + 时间", "Priority + time")}</option>
              <option value="time">{selectLabel("仅按时间", "Time only")}</option>
              <option value="created">{selectLabel("按添加顺序", "Creation order")}</option>
            </select>
          </label>
          <Toggle
            label={selectLabel("在今天视图显示逾期任务", "Show overdue tasks in Today")}
            checked={value.calendar.showOverdue}
            onChange={(checked) => updateCalendar({ ...value.calendar, showOverdue: checked })}
          />
          <Toggle
            label={selectLabel("保留已完成任务", "Keep completed tasks visible")}
            checked={value.calendar.showCompleted}
            onChange={(checked) => updateCalendar({ ...value.calendar, showCompleted: checked })}
          />
        </fieldset>

        <fieldset className="widget-config-section">
          <legend>{selectLabel("小部件内提醒", "In-widget reminders")}</legend>
          <label>
            <span>{selectLabel("新任务默认提前", "Default reminder")}</span>
            <select value={value.calendar.defaultReminderMinutes} onChange={(event) => updateCalendar({ ...value.calendar, defaultReminderMinutes: Number(event.target.value) as WidgetPreferences["calendar"]["defaultReminderMinutes"] })}>
              <option value={0}>{selectLabel("不提醒", "No reminder")}</option>
              <option value={5}>{selectLabel("提前 5 分钟", "5 minutes before")}</option>
              <option value={15}>{selectLabel("提前 15 分钟", "15 minutes before")}</option>
              <option value={30}>{selectLabel("提前 30 分钟", "30 minutes before")}</option>
              <option value={60}>{selectLabel("提前 1 小时", "1 hour before")}</option>
            </select>
            <small>{selectLabel("当前仅在新标签页打开时显示提醒，不会伪装成系统通知。", "Shown while the new-tab page is open; this is not a system notification.")}</small>
          </label>
        </fieldset>

        <fieldset className="widget-config-section">
          <legend>{selectLabel("地区与日历规则", "Locale & calendar rules")}</legend>
          <label>
            <span>{selectLabel("每周起始日", "First day of week")}</span>
            <select value={value.calendar.weekStartsOn} onChange={(event) => updateCalendar({ ...value.calendar, weekStartsOn: event.target.value as WidgetPreferences["calendar"]["weekStartsOn"] })}>
              <option value="locale">{selectLabel("跟随语言习惯", "Follow locale")}</option>
              <option value="monday">{selectLabel("星期一", "Monday")}</option>
              <option value="sunday">{selectLabel("星期日", "Sunday")}</option>
            </select>
          </label>
          <label>
            <span>{selectLabel("节日地区", "Holiday region")}</span>
            <select value={value.calendar.holidayRegion} onChange={(event) => updateCalendar({ ...value.calendar, holidayRegion: event.target.value as WidgetHolidayRegion })}>
              {regions.map(([region, source, english]) => <option key={region} value={region}>{localize(source, english)}</option>)}
            </select>
            <small>{selectLabel("内置标记只用于计划参考，不作为法定休假依据。", "Built-in markers are planning aids, not an authoritative leave calendar.")}</small>
          </label>
          <Toggle
            label={selectLabel("显示周序号", "Show week numbers")}
            checked={value.calendar.showWeekNumbers}
            onChange={(checked) => updateCalendar({ ...value.calendar, showWeekNumbers: checked })}
          />
        </fieldset>
      </ConfigurationShell>
    );
  }

  if (id === "world-clock") {
    const updateClock = (worldClock: WidgetPreferences["worldClock"]) => onChange({ ...value, worldClock });
    function toggleClock(clockId: WidgetWorldClockId) {
      const selected = value.worldClock.clockIds.includes(clockId);
      if (selected && value.worldClock.clockIds.length === 1) return;
      const clockIds = selected
        ? value.worldClock.clockIds.filter((item) => item !== clockId)
        : [...value.worldClock.clockIds, clockId].slice(0, 8);
      updateClock({ ...value.worldClock, clockIds });
    }
    function moveClock(clockId: WidgetWorldClockId, delta: -1 | 1) {
      const index = value.worldClock.clockIds.indexOf(clockId);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= value.worldClock.clockIds.length) return;
      const next = [...value.worldClock.clockIds];
      [next[index], next[target]] = [next[target]!, next[index]!];
      updateClock({ ...value.worldClock, clockIds: next });
    }
    const normalizedFilter = clockFilter.trim().toLowerCase();
    const filteredClocks = WORLD_CLOCKS.filter((clock) =>
      !normalizedFilter ||
      clock.city.toLowerCase().includes(normalizedFilter) ||
      clock.cityEn.toLowerCase().includes(normalizedFilter) ||
      clock.flag.toLowerCase().includes(normalizedFilter),
    );
    const presets: Array<{ label: string; ids: WidgetWorldClockId[] }> = [
      { label: selectLabel("出海核心", "Global Indie"), ids: ["shanghai", "san-francisco", "new-york", "london"] },
      { label: selectLabel("亚太协作", "APAC"), ids: ["shanghai", "tokyo", "singapore", "sydney"] },
      { label: selectLabel("欧美市场", "US & EU"), ids: ["new-york", "san-francisco", "london", "frankfurt"] },
    ];
    return (
      <ConfigurationShell
        title={selectLabel("世界时间设置", "World clock settings")}
        description={selectLabel("最多展示 8 个城市，可按展示顺序微调，并支持时差推演、昼夜状态与一键复制。", "Show up to eight cities, customize order, and inspect day/night status and relative offsets.")}
      >
        <label>
          <span>{selectLabel("时间样式", "Clock style")}</span>
          <select value={value.worldClock.style} onChange={(event) => updateClock({ ...value.worldClock, style: event.target.value as WidgetPreferences["worldClock"]["style"] })}>
            <option value="digital">{selectLabel("数字时间", "Digital")}</option>
            <option value="analog">{selectLabel("模拟钟表 + 数字", "Analog + digital")}</option>
          </select>
        </label>
        <label>
          <span>{selectLabel("小时制", "Hour cycle")}</span>
          <select value={value.worldClock.hourCycle} onChange={(event) => updateClock({ ...value.worldClock, hourCycle: event.target.value as WidgetPreferences["worldClock"]["hourCycle"] })}>
            <option value="auto">{selectLabel("跟随语言习惯", "Follow locale")}</option>
            <option value="24">24h</option>
            <option value="12">12h</option>
          </select>
        </label>
        <Toggle
          label={selectLabel("显示城市日期", "Show city date")}
          checked={value.worldClock.showDate}
          onChange={(checked) => updateClock({ ...value.worldClock, showDate: checked })}
        />
        <Toggle
          label={selectLabel("显示相对时差与昼夜", "Show relative offset & day/night")}
          checked={value.worldClock.showRelativeOffset ?? true}
          onChange={(checked) => updateClock({ ...value.worldClock, showRelativeOffset: checked })}
        />
        <div className="widget-config-wide widget-config-preset-bar">
          <span>{selectLabel("快速组合", "Quick presets")}</span>
          <div>
            {presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => updateClock({ ...value.worldClock, clockIds: preset.ids })}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
        <div className="widget-config-wide widget-config-ordered-list">
          <span>{selectLabel("已选顺序", "Selected order")} ({value.worldClock.clockIds.length}/8)</span>
          <div className="widget-config-chip-row">
            {value.worldClock.clockIds.map((clockId, index) => {
              const info = WORLD_CLOCKS.find((item) => item.id === clockId);
              if (!info) return null;
              return (
                <span key={clockId} className="widget-config-chip">
                  <span>{info.flag} {localize(info.city, info.cityEn)}</span>
                  <button type="button" disabled={index === 0} aria-label={`↑ ${info.city}`} onClick={() => moveClock(clockId, -1)}><ArrowUp size={11} /></button>
                  <button type="button" disabled={index === value.worldClock.clockIds.length - 1} aria-label={`↓ ${info.city}`} onClick={() => moveClock(clockId, 1)}><ArrowDown size={11} /></button>
                  {value.worldClock.clockIds.length > 1 && (
                    <button type="button" aria-label={`${selectLabel("移除", "Remove")} ${info.city}`} onClick={() => toggleClock(clockId)}><X size={11} /></button>
                  )}
                </span>
              );
            })}
          </div>
        </div>
        <label className="widget-config-wide">
          <span>{selectLabel("筛选城市", "Filter cities")}</span>
          <input
            type="text"
            value={clockFilter}
            placeholder={selectLabel("搜索城市或国家代码（如 东京 / US / UTC）", "Search city or region code (e.g. Tokyo / US / UTC)")}
            onChange={(event) => setClockFilter(event.target.value)}
          />
        </label>
        <fieldset className="widget-config-choices widget-config-wide">
          <legend>{selectLabel("城市（1–8 个）", "Cities (1–8)")}</legend>
          {filteredClocks.map((clock) => (
            <label key={clock.id}>
              <input type="checkbox" checked={value.worldClock.clockIds.includes(clock.id)} onChange={() => toggleClock(clock.id)} />
              <span>{clock.flag} · {localize(clock.city, clock.cityEn)}</span>
            </label>
          ))}
        </fieldset>
      </ConfigurationShell>
    );
  }

  if (id === "currency") {
    const updateCurrency = (currency: WidgetPreferences["currency"]) => onChange({
      ...value,
      currency,
      currencyBase: currency.base,
      currencyQuote: currency.quotes[0] ?? value.currencyQuote,
    });
    function setBase(base: WidgetCurrencyCode) {
      let quotes = value.currency.quotes.filter((quote) => quote !== base);
      if (quotes.length === 0) quotes = [base === "USD" ? "CNY" : "USD"];
      updateCurrency({ ...value.currency, base, quotes });
    }
    function toggleQuote(code: WidgetCurrencyCode) {
      const selected = value.currency.quotes.includes(code);
      if (selected && value.currency.quotes.length === 1) return;
      const quotes = selected
        ? value.currency.quotes.filter((quote) => quote !== code)
        : [...value.currency.quotes, code].slice(0, 8);
      updateCurrency({ ...value.currency, quotes });
    }
    function moveQuote(code: WidgetCurrencyCode, delta: -1 | 1) {
      const index = value.currency.quotes.indexOf(code);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= value.currency.quotes.length) return;
      const next = [...value.currency.quotes];
      [next[index], next[target]] = [next[target]!, next[index]!];
      updateCurrency({ ...value.currency, quotes: next });
    }
    const normalizedCurrencyFilter = currencyFilter.trim().toLowerCase();
    const filteredCurrencies = WIDGET_CURRENCIES.filter(
      (currency) =>
        currency.code !== value.currency.base &&
        (!normalizedCurrencyFilter ||
          currency.code.toLowerCase().includes(normalizedCurrencyFilter) ||
          currency.label.toLowerCase().includes(normalizedCurrencyFilter) ||
          currency.labelEn.toLowerCase().includes(normalizedCurrencyFilter)),
    );
    return (
      <ConfigurationShell
        title={selectLabel("货币换算设置", "Currency settings")}
        description={selectLabel("首页卡片支持在任意目标货币上直接输入反向换算，也可一键互换主币种并复制结果。", "Type in any currency card for instant bidirectional conversion, swap base currency, or copy results.")}
      >
        <label>
          <span>{selectLabel("源货币", "Base currency")}</span>
          <select value={value.currency.base} onChange={(event) => setBase(event.target.value as WidgetCurrencyCode)}>
            {WIDGET_CURRENCIES.map((currency) => <option key={currency.code} value={currency.code}>{currency.code} · {localize(currency.label, currency.labelEn)}</option>)}
          </select>
        </label>
        <label>
          <span>{selectLabel("默认换算金额", "Default amount")}</span>
          <input
            type="number"
            min={0.01}
            step="any"
            value={value.currency.defaultAmount ?? 100}
            onChange={(event) => {
              const num = Number(event.target.value);
              if (Number.isFinite(num) && num > 0) {
                updateCurrency({ ...value.currency, defaultAmount: num });
              }
            }}
          />
        </label>
        <label>
          <span>{selectLabel("汇率接口", "Currency provider")}</span>
          <select value={value.currency.provider} onChange={(event) => updateCurrency({ ...value.currency, provider: event.target.value as WidgetPreferences["currency"]["provider"] })}>
            <option value="frankfurter">Frankfurter</option>
            <option value="custom">{selectLabel("自定义 JSON 接口", "Custom JSON endpoint")}</option>
          </select>
        </label>
        {value.currency.provider === "custom" && (
          <label className="widget-config-wide">
            <span>{selectLabel("自定义 Endpoint", "Custom endpoint")}</span>
            <input type="url" placeholder="https://rates.example.com/latest" value={value.currency.customEndpoint} onChange={(event) => updateCurrency({ ...value.currency, customEndpoint: event.target.value })} />
            <small>{selectLabel("接口需接受 base、symbols 参数，并返回 rate 或 rates 对象。", "The endpoint must accept base and symbols and return either rate or a rates object.")}</small>
          </label>
        )}
        <div className="widget-config-wide widget-config-ordered-list">
          <span>{selectLabel("目标货币展示顺序", "Target currency order")} ({value.currency.quotes.length}/8)</span>
          <div className="widget-config-chip-row">
            {value.currency.quotes.map((code, index) => (
              <span key={code} className="widget-config-chip">
                <span>{code}</span>
                <button type="button" disabled={index === 0} aria-label={`↑ ${code}`} onClick={() => moveQuote(code, -1)}><ArrowUp size={11} /></button>
                <button type="button" disabled={index === value.currency.quotes.length - 1} aria-label={`↓ ${code}`} onClick={() => moveQuote(code, 1)}><ArrowDown size={11} /></button>
                {value.currency.quotes.length > 1 && (
                  <button type="button" aria-label={`${selectLabel("移除", "Remove")} ${code}`} onClick={() => toggleQuote(code)}><X size={11} /></button>
                )}
              </span>
            ))}
          </div>
        </div>
        <label className="widget-config-wide">
          <span>{selectLabel("筛选目标货币", "Filter currencies")}</span>
          <input
            type="text"
            value={currencyFilter}
            placeholder={selectLabel("输入货币代码或名称（如 USD / 日元）", "Search currency code or name (e.g. USD / Yen)")}
            onChange={(event) => setCurrencyFilter(event.target.value)}
          />
        </label>
        <fieldset className="widget-config-choices widget-config-wide">
          <legend>{selectLabel("目标货币（1–8 种）", "Target currencies (1–8)")}</legend>
          {filteredCurrencies.map((currency) => (
            <label key={currency.code}>
              <input type="checkbox" checked={value.currency.quotes.includes(currency.code)} onChange={() => toggleQuote(currency.code)} />
              <span>{currency.code} · {localize(currency.label, currency.labelEn)}</span>
            </label>
          ))}
        </fieldset>
      </ConfigurationShell>
    );
  }

  if (id === "hot-search") {
    const updateHotSearch = (hotSearch: WidgetPreferences["hotSearch"]) => onChange({ ...value, hotSearch });
    function togglePlatform(platform: WidgetHotSearchPlatform) {
      const selected = value.hotSearch.platforms.includes(platform);
      if (selected && value.hotSearch.platforms.length === 1) return;
      const nextPlatforms = selected
        ? value.hotSearch.platforms.filter((item) => item !== platform)
        : [...value.hotSearch.platforms, platform];
      updateHotSearch({
        ...value.hotSearch,
        platforms: nextPlatforms,
        defaultPlatform: nextPlatforms.includes(value.hotSearch.defaultPlatform)
          ? value.hotSearch.defaultPlatform
          : nextPlatforms[0]!,
      });
    }
    function applyHotPreset(nextPlatforms: WidgetHotSearchPlatform[]) {
      updateHotSearch({
        ...value.hotSearch,
        platforms: nextPlatforms,
        defaultPlatform: nextPlatforms.includes(value.hotSearch.defaultPlatform)
          ? value.hotSearch.defaultPlatform
          : nextPlatforms[0]!,
      });
    }
    async function authorizeSelectedPlatforms() {
      const granted = await requestHostPermissions(allHotSearchServiceUrls(value.hotSearch.platforms));
      setHotAuthStatus(
        granted
          ? selectLabel("已授权所选热搜平台域名，首页可无缝秒切。", "Access granted for all selected trending sources.")
          : selectLabel("域名授权未通过，可在首页按需单独授权。", "Permission was not granted."),
      );
    }
    const platformGroups = [
      { id: "china", label: selectLabel("国内热点", "China trends") },
      { id: "global", label: selectLabel("全球科技与产品", "Global tech and products") },
      { id: "seo", label: selectLabel("SEO 出海", "Global SEO") },
    ] as const;
    return (
      <ConfigurationShell
        title={selectLabel("多平台热搜设置", "Trending settings")}
        description={selectLabel("覆盖国内热点、全球科技产品与 SEO 出海信号；首页支持分组快筛、滚轮横滑与一键批量授权。", "Cover China trends, global tech products, and SEO signals with category filters and batch permission grant.")}
      >
        <label>
          <span>{selectLabel("默认平台", "Default platform")}</span>
          <select value={value.hotSearch.defaultPlatform} onChange={(event) => updateHotSearch({ ...value.hotSearch, defaultPlatform: event.target.value as WidgetHotSearchPlatform })}>
            {HOT_SEARCH_PLATFORMS.filter(({ id: platform }) => value.hotSearch.platforms.includes(platform)).map((platform) => (
              <option key={platform.id} value={platform.id}>{localize(platform.label, platform.labelEn)}</option>
            ))}
          </select>
        </label>
        <label>
          <span>{selectLabel("榜单长度", "List length")}</span>
          <select value={value.hotSearch.itemLimit} onChange={(event) => updateHotSearch({ ...value.hotSearch, itemLimit: event.target.value === "all" ? "all" : Number(event.target.value) as 10 | 20 | 50 })}>
            <option value={10}>Top 10</option>
            <option value={20}>Top 20</option>
            <option value={50}>Top 50</option>
            <option value="all">{selectLabel("完整列表（最多 50 条）", "Full list (up to 50)")}</option>
          </select>
        </label>
        {value.hotSearch.platforms.includes("google-trends") && (
          <label className="widget-config-wide">
            <span>{selectLabel("Google Trends 目标市场", "Google Trends target market")}</span>
            <select value={value.hotSearch.googleTrendsGeo} onChange={(event) => updateHotSearch({ ...value.hotSearch, googleTrendsGeo: event.target.value as WidgetGoogleTrendsGeo })}>
              {GOOGLE_TRENDS_REGIONS.map((region) => (
                <option key={region.code} value={region.code}>{localize(region.label, region.labelEn)} · {region.code}</option>
              ))}
            </select>
          </label>
        )}
        <div className="widget-config-wide widget-config-preset-bar">
          <span>{selectLabel("快捷组合", "Quick presets")}</span>
          <div>
            <button type="button" onClick={() => applyHotPreset(["google-trends", "product-hunt", "hacker-news", "github", "search-engine-land", "search-engine-journal"])}>{selectLabel("出海站长", "Global SEO")}</button>
            <button type="button" onClick={() => applyHotPreset(["baidu", "weibo", "zhihu", "bilibili"])}>{selectLabel("国内热点", "China")}</button>
            <button type="button" onClick={() => applyHotPreset(["github", "hacker-news", "product-hunt", "dev-community", "lobsters"])}>{selectLabel("开发者", "Developers")}</button>
            <button type="button" onClick={() => applyHotPreset(HOT_SEARCH_PLATFORMS.map((item) => item.id))}>{selectLabel("全选", "All")}</button>
          </div>
        </div>
        <div className="widget-config-wide widget-config-auth-banner">
          <button type="button" onClick={() => void authorizeSelectedPlatforms()}>
            <ShieldCheck size={15} weight="duotone" />
            {selectLabel("一键授权已选平台域名", "Authorize all selected sources")}
          </button>
          {hotAuthStatus && <small role="status">{hotAuthStatus}</small>}
        </div>
        <small className="hot-search-source-note widget-config-wide">
          {selectLabel(
            "微博热搜经开源 RSSHub 公共节点读取，不携带微博登录 Cookie；远程源暂时不可用时继续展示最近缓存。",
            "Weibo Trends is read through a public open-source RSSHub node without Weibo login cookies; the last cache remains available if a remote source is temporarily unavailable.",
          )}
        </small>
        <fieldset className="hot-search-platform-groups widget-config-wide">
          <legend>{selectLabel("展示平台", "Visible platforms")}</legend>
          {platformGroups.map((group) => (
            <div className="hot-search-platform-group" key={group.id} role="group" aria-label={group.label}>
              <strong>{group.label}</strong>
              <div className="widget-config-choices">
                {HOT_SEARCH_PLATFORMS.filter((platform) => platform.group === group.id).map((platform) => (
                  <label key={platform.id}>
                    <input type="checkbox" checked={value.hotSearch.platforms.includes(platform.id)} onChange={() => togglePlatform(platform.id)} />
                    <span>{localize(platform.label, platform.labelEn)}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </fieldset>
      </ConfigurationShell>
    );
  }

  const display = value.display;
  const updateDisplay = (patch: Partial<WidgetPreferences["display"]>) =>
    onChange({ ...value, display: { ...display, ...patch } });
  const simpleConfig = (() => {
    switch (id) {
      case "bookmark-stats":
        return <Toggle label={selectLabel("显示 AI 标签覆盖率", "Show AI tag coverage")} checked={display.bookmarkStatsShowCoverage} onChange={(checked) => updateDisplay({ bookmarkStatsShowCoverage: checked })} />;
      case "ai-progress":
        return <Toggle label={selectLabel("显示最近更新时间", "Show latest update time")} checked={display.aiProgressShowUpdatedAt} onChange={(checked) => updateDisplay({ aiProgressShowUpdatedAt: checked })} />;
      case "bookmark-health":
        return <Toggle label={selectLabel("显示重复与死链明细", "Show duplicate and dead-link details")} checked={display.bookmarkHealthShowDetails} onChange={(checked) => updateDisplay({ bookmarkHealthShowDetails: checked })} />;
      case "recent-bookmarks":
        return <NumberSelect label={selectLabel("展示数量", "Items to show")} value={display.recentBookmarkLimit} values={[3, 5, 8]} onChange={(next) => updateDisplay({ recentBookmarkLimit: next as 3 | 5 | 8 })} />;
      case "tag-overview":
        return <NumberSelect label={selectLabel("最多展示标签", "Maximum tags")} value={display.tagLimit} values={[8, 12, 20]} onChange={(next) => updateDisplay({ tagLimit: next as 8 | 12 | 20 })} />;
      case "focus-timer":
        return <NumberSelect label={selectLabel("默认专注时长（分钟）", "Default focus duration (minutes)")} value={display.focusMinutes} values={[15, 25, 45, 60]} onChange={(next) => updateDisplay({ focusMinutes: next as 15 | 25 | 45 | 60 })} />;
      case "quick-note":
        return <NumberSelect label={selectLabel("便签字数上限", "Note character limit")} value={display.quickNoteMaxLength} values={[400, 800, 1600]} onChange={(next) => updateDisplay({ quickNoteMaxLength: next as 400 | 800 | 1600 })} />;
      case "daily-quote":
        return (
          <>
            <label>
              <span>{selectLabel("内容集合", "Quote collection")}</span>
              <select value={display.dailyQuoteCollection} onChange={(event) => updateDisplay({ dailyQuoteCollection: event.target.value as WidgetPreferences["display"]["dailyQuoteCollection"] })}>
                <option value="auto">{selectLabel("跟随界面语言", "Follow interface language")}</option>
                <option value="chinese">{selectLabel("中国古籍", "Chinese classics")}</option>
                <option value="global">{selectLabel("世界格言", "Global quotations")}</option>
              </select>
            </label>
            <Toggle label={selectLabel("显示出处", "Show source")} checked={display.dailyQuoteShowSource} onChange={(checked) => updateDisplay({ dailyQuoteShowSource: checked })} />
          </>
        );
    }
  })();
  return (
    <ConfigurationShell
      title={selectLabel("独立显示设置", "Widget display settings")}
      description={selectLabel("此设置只影响当前小部件。", "These settings affect only this widget.")}
    >
      {simpleConfig}
    </ConfigurationShell>
  );
}

function ConfigurationShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="widget-config-panel" aria-label={title}>
      <header><strong>{title}</strong><small>{description}</small></header>
      <div className="widget-config-fields">{children}</div>
    </section>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange(checked: boolean): void;
}) {
  return (
    <label className="widget-config-toggle">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

function NumberSelect({
  label,
  value,
  values,
  onChange,
}: {
  label: string;
  value: number;
  values: number[];
  onChange(value: number): void;
}) {
  return (
    <label>
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {values.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
    </label>
  );
}
