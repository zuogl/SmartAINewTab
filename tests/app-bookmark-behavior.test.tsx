import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "@/app/App";
import { DEFAULT_SETTINGS } from "@/domain/constants";
import { buildWorkspaceFromBookmarks, createCategory } from "@/domain/layout";
import type { BookmarkRecord, SearchResolution } from "@/domain/types";
import { resolveSmartSearch } from "@/services/ai";
import { database } from "@/services/database";
import type { AppRuntime } from "@/services/runtime";
import { loadSettings, loadWorkspace, saveSettings, saveWorkspace } from "@/services/storage";

vi.mock("@/services/ai", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/services/ai")>(),
  resolveSmartSearch: vi.fn(),
}));

vi.mock("@/services/favicon", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/services/favicon")>(),
  preloadFaviconCollection: vi.fn(async () => undefined),
  resolveFavicon: vi.fn(async () => ({ status: "failed" as const })),
}));

const bookmarks: BookmarkRecord[] = [
  { id: "one", title: "Example One", url: "https://one.example.com", source: "preview", folderPath: [], tags: [], aiTags: [] },
  { id: "two", title: "Example Two", url: "https://two.example.com", source: "preview", folderPath: [], tags: [], aiTags: [] },
];

function searchResult(count = 1, action: SearchResolution["action"] = "candidates"): SearchResolution {
  return {
    query: "example",
    source: "ai",
    confidence: 0.8,
    action,
    hits: bookmarks.slice(0, count).map((bookmark) => ({ bookmark, score: 80, reasons: [] })),
  };
}

const runtime: AppRuntime = {
  kind: "preview",
  loadBookmarks: vi.fn(async () => structuredClone(bookmarks)),
  saveBookmark: vi.fn(),
  deleteBookmark: vi.fn(async () => undefined),
  restoreBookmarks: vi.fn(async () => []),
  openUrl: vi.fn(async () => undefined),
  faviconUrl: vi.fn(() => undefined),
  requestHostPermissions: vi.fn(async () => true),
  notifyBackground: vi.fn(async () => undefined),
};

async function startBookmarkSearch() {
  await screen.findByRole("textbox", { name: "搜索网页" });
  fireEvent.click(screen.getByRole("button", { name: "Bookmarks" }));
  const input = screen.getByRole("textbox", { name: "搜索全部书签" });
  fireEvent.change(input, { target: { value: "example" } });
  fireEvent.submit(input.closest("form")!);
  return input;
}

describe("bookmark search and automatic empty-category cleanup", () => {
  beforeEach(async () => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(resolveSmartSearch).mockReset();
    await Promise.all([database.jobs.clear(), database.metadata.clear(), database.backgrounds.clear()]);
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ backgrounds: [] })));
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => window.setTimeout(callback, 0));
    vi.stubGlobal("cancelAnimationFrame", (handle: number) => window.clearTimeout(handle));
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
    const layout = buildWorkspaceFromBookmarks(bookmarks);
    layout.categories.push(createCategory("空大类"));
    await saveWorkspace(layout);
    await saveSettings({ ...DEFAULT_SETTINGS, widgets: { ...DEFAULT_SETTINGS.widgets, enabled: false } });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each([false, true])("opens exactly one match using openInNewTab=%s, only after submitting", async (openInNewTab) => {
    await saveSettings({ ...await loadSettings(), openInNewTab });
    vi.mocked(resolveSmartSearch).mockResolvedValue(searchResult());
    render(<App runtime={runtime} />);
    await screen.findByRole("textbox", { name: "搜索网页" });
    fireEvent.click(screen.getByRole("button", { name: "Bookmarks" }));
    const input = screen.getByRole("textbox", { name: "搜索全部书签" });
    fireEvent.change(input, { target: { value: "example" } });
    expect(runtime.openUrl).not.toHaveBeenCalled();
    expect(resolveSmartSearch).not.toHaveBeenCalled();

    fireEvent.submit(input.closest("form")!);
    await waitFor(() => expect(runtime.openUrl).toHaveBeenCalledExactlyOnceWith(bookmarks[0]!.url, openInNewTab));
  });

  it.each([
    [0, "empty"],
    [0, "error"],
    [0, "unavailable"],
    [2, "candidates"],
    [2, "focus"],
  ] as const)("does not auto-open %s results with action %s", async (count, action) => {
    vi.mocked(resolveSmartSearch).mockResolvedValue(searchResult(count, action));
    render(<App runtime={runtime} />);
    await startBookmarkSearch();
    await waitFor(() => expect(document.querySelector(`.search-feedback-${action}`)).toBeInTheDocument());
    expect(runtime.openUrl).not.toHaveBeenCalled();
  });

  it.each(["edit", "clear", "switch", "unmount"])("ignores a pending single match after %s", async (change) => {
    let complete!: (result: SearchResolution) => void;
    vi.mocked(resolveSmartSearch).mockReturnValue(new Promise((resolve) => { complete = resolve; }));
    const view = render(<App runtime={runtime} />);
    const input = await startBookmarkSearch();
    if (change === "edit" || change === "clear") {
      fireEvent.change(input, { target: { value: change === "edit" ? "new query" : "" } });
    } else if (change === "switch") {
      fireEvent.click(screen.getByRole("button", { name: "Web" }));
    } else {
      view.unmount();
    }
    await act(async () => { complete(searchResult()); });
    expect(runtime.openUrl).not.toHaveBeenCalled();
    expect(document.querySelector(".search-feedback")).not.toBeInTheDocument();
  });

  it("opens only the latest submitted search when responses arrive out of order", async () => {
    let completeFirst!: (result: SearchResolution) => void;
    vi.mocked(resolveSmartSearch)
      .mockReturnValueOnce(new Promise((resolve) => { completeFirst = resolve; }))
      .mockResolvedValueOnce({ ...searchResult(1, "focus"), hits: [{ bookmark: bookmarks[1]!, score: 99, reasons: [] }] });
    render(<App runtime={runtime} />);
    const input = await startBookmarkSearch();
    fireEvent.submit(input.closest("form")!);
    await waitFor(() => expect(runtime.openUrl).toHaveBeenCalledExactlyOnceWith(bookmarks[1]!.url, false));
    await act(async () => { completeFirst(searchResult()); });
    expect(runtime.openUrl).toHaveBeenCalledTimes(1);
  });

  it("saves the opt-in switch and removes existing empty categories immediately", async () => {
    render(<App runtime={runtime} />);
    await screen.findByRole("textbox", { name: "搜索网页" });
    expect(screen.getByRole("button", { name: "空大类（右键管理）" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "设置" }));
    fireEvent.click(screen.getByRole("button", { name: "通用偏好" }));
    const toggle = screen.getByRole("checkbox", { name: /^自动删除空大类/ });
    expect(toggle).not.toBeChecked();
    fireEvent.click(toggle);
    expect(await loadSettings()).toMatchObject({ autoDeleteEmptyCategories: false });
    fireEvent.click(screen.getByRole("button", { name: "保存设置" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "空大类（右键管理）" })).not.toBeInTheDocument());
    await waitFor(async () => {
      expect(await loadSettings()).toMatchObject({ autoDeleteEmptyCategories: true });
      expect((await loadWorkspace())?.categories.map((category) => category.title)).toEqual(["未分类"]);
    });
    expect(runtime.deleteBookmark).not.toHaveBeenCalled();
  });

  it("cleans saved empty categories on load and guides creation to the cleanup setting", async () => {
    await saveSettings({ ...await loadSettings(), autoDeleteEmptyCategories: true });
    render(<App runtime={runtime} />);
    await screen.findByRole("textbox", { name: "搜索网页" });
    await waitFor(async () => {
      expect(screen.queryByRole("button", { name: "空大类（右键管理）" })).not.toBeInTheDocument();
      expect((await loadWorkspace())?.categories).toHaveLength(1);
    });
    fireEvent.click(screen.getByRole("button", { name: "新增大分类" }));
    expect(await screen.findByRole("checkbox", { name: /^自动删除空大类/ })).toBeChecked();
    expect(screen.getByText("新增空大类前，请先关闭自动删除空大类。")).toBeInTheDocument();
  });
});
