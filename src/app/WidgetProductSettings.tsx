import { useEffect, useMemo, useState } from "react";
import { DEFAULT_BOOKMARK_HEALTH_PREFERENCES } from "@/domain/bookmarkHealth";
import { buildWorkspaceFromBookmarks } from "@/domain/layout";
import type {
  AiJob,
  BookmarkHealthPreferences,
  BookmarkRecord,
  WidgetId,
  WidgetPreferences,
  WidgetSize,
  WorkspaceLayout,
} from "@/domain/types";
import { WidgetConfiguration } from "./WidgetConfiguration";
import { WidgetPreview, type WidgetPreviewScenario } from "./WidgetDashboard";
import { useI18n } from "@/i18n";

export function WidgetProductSettings({
  id,
  value,
  onChange,
  bookmarks = [],
  workspace,
  jobs = [],
  healthPreferences = DEFAULT_BOOKMARK_HEALTH_PREFERENCES,
}: {
  id: WidgetId;
  value: WidgetPreferences;
  onChange(next: WidgetPreferences): void;
  bookmarks?: BookmarkRecord[];
  workspace?: WorkspaceLayout;
  jobs?: AiJob[];
  healthPreferences?: BookmarkHealthPreferences;
}) {
  const { localize } = useI18n();
  const [previewNow, setPreviewNow] = useState(() => new Date());
  const [previewScenario, setPreviewScenario] = useState<WidgetPreviewScenario>("normal");
  const previewWorkspace = useMemo(
    () => workspace ?? buildWorkspaceFromBookmarks(bookmarks),
    [bookmarks, workspace],
  );

  useEffect(() => {
    setPreviewScenario("normal");
    setPreviewNow(new Date());
    const timer = window.setInterval(() => setPreviewNow(new Date()), 1_000);
    return () => window.clearInterval(timer);
  }, [id]);

  function setWidgetSize(size: WidgetSize) {
    onChange({ ...value, sizes: { ...value.sizes, [id]: size } });
  }

  return (
    <div className="widget-product-dialog">
      <div className="widget-product-dialog-layout">
        <WidgetPreview
          id={id}
          preferences={value}
          healthPreferences={healthPreferences}
          now={previewNow}
          bookmarks={bookmarks}
          workspace={previewWorkspace}
          jobs={jobs}
          onPreferencesChange={onChange}
          scenario={previewScenario}
          onScenarioChange={setPreviewScenario}
          onSizeChange={setWidgetSize}
        />
        <WidgetConfiguration id={id} value={value} onChange={onChange} />
      </div>
      <footer className="widget-product-dialog-footer">
        {localize(
          "设置会自动保存并立即反映到首页小部件。",
          "Changes save automatically and appear in the dashboard widget immediately.",
        )}
      </footer>
    </div>
  );
}
