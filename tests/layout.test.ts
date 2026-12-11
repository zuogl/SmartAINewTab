import { describe, expect, it } from "vitest";
import {
  buildWorkspaceFromBookmarks,
  createCategory,
  createGroup,
  createGroupFromBookmarkDrop,
  dissolveGroupInCategory,
  getCategoryRootOrder,
  moveBookmarkInWorkspace,
  moveBookmarkRelativeInWorkspace,
  moveBookmarkRelativeToRootItemInWorkspace,
  moveGroupInWorkspace,
  reconcileWorkspace,
  removeEmptyCategories,
  visibleCategoriesForDisplay,
} from "@/domain/layout";
import type { BookmarkRecord } from "@/domain/types";

function bookmark(
  id: string,
  title: string,
  folderPath: string[],
): BookmarkRecord {
  return {
    id,
    title,
    url: `https://${id}.example.com`,
    source: "chrome",
    folderPath,
    tags: [],
    aiTags: [],
  };
}

describe("reversible sidecar layout", () => {
  it("deletes empty categories including empty groups, but preserves nested bookmarks and the system inbox", () => {
    const workspace = buildWorkspaceFromBookmarks([
      bookmark("one", "One", []),
      bookmark("two", "Two", []),
    ]);
    const empty = createCategory("空大类");
    empty.groups.push(createGroup("空分组"));
    const nested = createCategory("分组网站");
    const group = createGroup("网站");
    nested.groups.push(group);
    const loose = createCategory("直属网站");
    workspace.categories.push(empty, nested, loose);
    moveBookmarkInWorkspace(workspace, "one", nested.id, group.id);
    moveBookmarkInWorkspace(workspace, "two", loose.id);
    workspace.activeCategoryId = empty.id;
    const before = structuredClone(workspace);

    const cleaned = removeEmptyCategories(workspace);

    expect(workspace).toEqual(before);
    expect(cleaned.categories.map((category) => category.title)).toEqual([
      "未分类", "分组网站", "直属网站",
    ]);
    expect(cleaned.activeCategoryId).toBe(nested.id);
    expect(cleaned.categories[1]?.groups[0]?.bookmarkIds).toEqual(["one"]);
    expect(cleaned.categories[2]?.bookmarkIds).toEqual(["two"]);
    expect(removeEmptyCategories(cleaned)).toBe(cleaned);
  });

  it("removes a category after its last bookmark is moved out or deleted", () => {
    const one = bookmark("one", "One", []);
    const workspace = buildWorkspaceFromBookmarks([one]);
    const category = createCategory("临时");
    workspace.categories.push(category);
    moveBookmarkInWorkspace(workspace, one.id, category.id);
    expect(removeEmptyCategories(workspace)).toBe(workspace);

    const afterDeletion = removeEmptyCategories(reconcileWorkspace(workspace, []));
    expect(afterDeletion.categories.map((item) => item.title)).toEqual(["未分类"]);
    expect(afterDeletion.activeCategoryId).toBe(afterDeletion.categories[0]?.id);

    moveBookmarkInWorkspace(workspace, one.id, workspace.categories[0]!.id);
    expect(removeEmptyCategories(workspace).categories.map((item) => item.title)).toEqual(["未分类"]);
  });

  it("puts every Chrome bookmark in one unclassified category without mutating bookmarks", () => {
    const bookmarks = [
      bookmark("one", "One", ["书签栏", "工作"]),
      bookmark("two", "Two", ["其他书签"]),
    ];
    const before = structuredClone(bookmarks);
    const workspace = buildWorkspaceFromBookmarks(bookmarks);

    expect(workspace.categories.map((item) => item.title)).toEqual(["未分类"]);
    expect(workspace.categories[0]?.bookmarkIds).toEqual(["one", "two"]);
    expect(bookmarks).toEqual(before);
  });

  it("hides only an empty unclassified category when the display preference is off", () => {
    const workspace = buildWorkspaceFromBookmarks([
      bookmark("one", "One", ["书签栏"]),
    ]);
    const target = createCategory(
      "开发",
      workspace.categories.map((category) => category.icon),
    );
    workspace.categories.push(target);
    moveBookmarkInWorkspace(workspace, "one", target.id);

    expect(
      visibleCategoriesForDisplay(workspace.categories, false).map(
        (category) => category.title,
      ),
    ).toEqual(["开发"]);
    expect(
      visibleCategoriesForDisplay(workspace.categories, true).map(
        (category) => category.title,
      ),
    ).toEqual(["未分类", "开发"]);

    moveBookmarkInWorkspace(
      workspace,
      "one",
      workspace.categories[0]!.id,
    );
    expect(
      visibleCategoriesForDisplay(workspace.categories, false).map(
        (category) => category.title,
      ),
    ).toEqual(["未分类", "开发"]);
  });

  it("preserves user order and only appends newly discovered bookmarks", () => {
    const bookmarks = [
      bookmark("one", "One", ["工作"]),
      bookmark("two", "Two", ["工作"]),
      bookmark("three", "Three", ["工作"]),
    ];
    const workspace = buildWorkspaceFromBookmarks(bookmarks.slice(0, 2));
    workspace.categories[0]!.bookmarkIds = ["two", "one"];

    const reconciled = reconcileWorkspace(workspace, bookmarks);

    expect(reconciled.categories[0]!.bookmarkIds).toEqual([
      "two",
      "one",
      "three",
    ]);
  });

  it("normalizes legacy categories into a stable mixed root order", () => {
    const bookmarks = [
      bookmark("one", "One", ["工作"]),
      bookmark("two", "Two", ["工作"]),
      bookmark("three", "Three", ["工作"]),
    ];
    const workspace = buildWorkspaceFromBookmarks(bookmarks);
    const category = workspace.categories[0]!;
    const group = createGroup("工具");
    group.bookmarkIds.push("three");
    category.bookmarkIds = ["one", "two"];
    category.groups.push(group);
    delete category.rootOrder;

    const reconciled = reconcileWorkspace(workspace, bookmarks);

    expect(reconciled.categories[0]?.rootOrder).toEqual([
      "one",
      "two",
      group.id,
    ]);
  });

  it("moves a bookmark across categories and groups exactly once", () => {
    const workspace = buildWorkspaceFromBookmarks([
      bookmark("one", "One", ["书签栏"]),
      bookmark("two", "Two", ["书签栏"]),
    ]);
    const target = createCategory(
      "开发",
      workspace.categories.map((category) => category.icon),
    );
    const targetGroup = {
      id: "group-development",
      title: "开发工具",
      collapsed: false,
      bookmarkIds: [] as string[],
    };
    target.groups.push(targetGroup);
    workspace.categories.push(target);

    expect(
      moveBookmarkInWorkspace(
        workspace,
        "one",
        target.id,
        targetGroup.id,
      ),
    ).toBe(true);
    expect(workspace.categories[0]?.bookmarkIds).toEqual(["two"]);
    expect(targetGroup.bookmarkIds).toEqual(["one"]);
    expect(workspace.activeCategoryId).toBe(target.id);
  });

  it("moves a grouped bookmark back to the large-category root", () => {
    const workspace = buildWorkspaceFromBookmarks([
      bookmark("one", "One", ["书签栏"]),
      bookmark("two", "Two", ["书签栏"]),
    ]);
    const category = workspace.categories[0]!;
    const group = {
      id: "group-tools",
      title: "工具",
      collapsed: false,
      bookmarkIds: [] as string[],
    };
    category.groups.push(group);
    moveBookmarkInWorkspace(workspace, "one", category.id, group.id);

    expect(moveBookmarkInWorkspace(workspace, "one", category.id)).toBe(true);
    expect(group.bookmarkIds).toEqual([]);
    expect(category.bookmarkIds).toEqual(["two", "one"]);
  });

  it("reorders loose bookmarks without creating a group", () => {
    const workspace = buildWorkspaceFromBookmarks([
      bookmark("one", "One", ["书签栏"]),
      bookmark("two", "Two", ["书签栏"]),
      bookmark("three", "Three", ["书签栏"]),
    ]);
    const category = workspace.categories[0]!;

    expect(
      moveBookmarkRelativeInWorkspace(
        workspace,
        "three",
        "one",
        category.id,
        undefined,
        "before",
      ),
    ).toBe(true);
    expect(category.bookmarkIds).toEqual(["three", "one", "two"]);
    expect(category.groups).toEqual([]);
  });

  it("keeps loose bookmark placement exact when a group sits between targets", () => {
    const workspace = buildWorkspaceFromBookmarks([
      bookmark("one", "One", ["书签栏"]),
      bookmark("two", "Two", ["书签栏"]),
      bookmark("three", "Three", ["书签栏"]),
    ]);
    const category = workspace.categories[0]!;
    const group = createGroup("工具");
    category.groups.push(group);
    category.rootOrder = ["one", group.id, "two", "three"];

    expect(
      moveBookmarkRelativeInWorkspace(
        workspace,
        "three",
        "one",
        category.id,
        undefined,
        "after",
      ),
    ).toBe(true);
    expect(getCategoryRootOrder(category)).toEqual([
      "one",
      "three",
      group.id,
      "two",
    ]);
  });

  it("moves a whole group among loose bookmarks and across categories", () => {
    const workspace = buildWorkspaceFromBookmarks([
      bookmark("one", "One", ["书签栏"]),
      bookmark("two", "Two", ["书签栏"]),
      bookmark("three", "Three", ["书签栏"]),
      bookmark("four", "Four", ["书签栏"]),
    ]);
    const source = workspace.categories[0]!;
    const target = createCategory("开发");
    workspace.categories.push(target);
    moveBookmarkInWorkspace(workspace, "four", target.id);
    const group = createGroup("组合");
    source.groups.push(group);
    moveBookmarkInWorkspace(workspace, "one", source.id, group.id);
    moveBookmarkInWorkspace(workspace, "two", source.id, group.id);
    source.rootOrder = [group.id, "three"];

    expect(
      moveGroupInWorkspace(
        workspace,
        group.id,
        source.id,
        source.id,
        "three",
      ),
    ).toBe(true);
    expect(getCategoryRootOrder(source)).toEqual(["three", group.id]);

    expect(
      moveGroupInWorkspace(
        workspace,
        group.id,
        source.id,
        target.id,
        "four",
      ),
    ).toBe(true);
    expect(source.groups).toEqual([]);
    expect(getCategoryRootOrder(source)).toEqual(["three"]);
    expect(getCategoryRootOrder(target)).toEqual([group.id, "four"]);
    expect(target.groups[0]?.bookmarkIds).toEqual(["one", "two"]);
  });

  it("places a loose bookmark before or after a group without joining it", () => {
    const workspace = buildWorkspaceFromBookmarks([
      bookmark("one", "One", ["书签栏"]),
      bookmark("two", "Two", ["书签栏"]),
      bookmark("three", "Three", ["书签栏"]),
    ]);
    const category = workspace.categories[0]!;
    const group = createGroup("组合");
    category.groups.push(group);
    moveBookmarkInWorkspace(workspace, "two", category.id, group.id);
    category.rootOrder = [group.id, "one", "three"];

    expect(
      moveBookmarkRelativeToRootItemInWorkspace(
        workspace,
        "three",
        group.id,
        category.id,
        "before",
      ),
    ).toBe(true);
    expect(getCategoryRootOrder(category)).toEqual([
      "three",
      group.id,
      "one",
    ]);
    expect(group.bookmarkIds).toEqual(["two"]);
    expect(category.bookmarkIds).toEqual(["three", "one"]);
  });

  it("moves and inserts a bookmark at an exact position across categories", () => {
    const workspace = buildWorkspaceFromBookmarks([
      bookmark("one", "One", ["书签栏"]),
      bookmark("two", "Two", ["书签栏"]),
      bookmark("three", "Three", ["书签栏"]),
      bookmark("four", "Four", ["书签栏"]),
      bookmark("five", "Five", ["书签栏"]),
    ]);
    const source = workspace.categories[0]!;
    const target = createCategory("开发");
    workspace.categories.push(target);
    moveBookmarkInWorkspace(workspace, "four", target.id);
    moveBookmarkInWorkspace(workspace, "five", target.id);

    expect(
      moveBookmarkRelativeInWorkspace(
        workspace,
        "two",
        "five",
        target.id,
        undefined,
        "before",
      ),
    ).toBe(true);
    expect(source.bookmarkIds).toEqual(["one", "three"]);
    expect(target.bookmarkIds).toEqual(["four", "two", "five"]);
    expect(workspace.activeCategoryId).toBe(target.id);
  });

  it("reorders bookmarks inside an existing group instead of nesting groups", () => {
    const workspace = buildWorkspaceFromBookmarks([
      bookmark("one", "One", ["书签栏"]),
      bookmark("two", "Two", ["书签栏"]),
      bookmark("three", "Three", ["书签栏"]),
    ]);
    const category = workspace.categories[0]!;
    const group = {
      id: "group-tools",
      title: "工具",
      collapsed: false,
      bookmarkIds: [] as string[],
    };
    category.groups.push(group);
    for (const id of ["one", "two", "three"]) {
      moveBookmarkInWorkspace(workspace, id, category.id, group.id);
    }

    expect(
      moveBookmarkRelativeInWorkspace(
        workspace,
        "three",
        "one",
        category.id,
        group.id,
        "before",
      ),
    ).toBe(true);
    expect(group.bookmarkIds).toEqual(["three", "one", "two"]);
    expect(category.groups).toHaveLength(1);
  });

  it("creates a uniquely named group when one bookmark is dropped on another", () => {
    const workspace = buildWorkspaceFromBookmarks([
      bookmark("one", "One", ["书签栏"]),
      bookmark("two", "Two", ["书签栏"]),
      bookmark("three", "Three", ["书签栏"]),
    ]);
    const category = workspace.categories[0]!;
    category.groups.push({
      id: "existing-group",
      title: "新分组",
      collapsed: false,
      bookmarkIds: [],
    });

    const created = createGroupFromBookmarkDrop(
      workspace,
      "one",
      "two",
      category.id,
    );

    expect(created?.title).toBe("新分组 2");
    expect(created?.bookmarkIds).toEqual(["two", "one"]);
    expect(category.bookmarkIds).toEqual(["three"]);
    expect(getCategoryRootOrder(category)).toEqual([
      created!.id,
      "three",
      "existing-group",
    ]);
  });

  it("dissolves a group back into loose bookmarks at the same visual position", () => {
    const workspace = buildWorkspaceFromBookmarks([
      bookmark("one", "One", ["书签栏"]),
      bookmark("two", "Two", ["书签栏"]),
      bookmark("three", "Three", ["书签栏"]),
      bookmark("four", "Four", ["书签栏"]),
    ]);
    const category = workspace.categories[0]!;
    const group = createGroup("组合");
    category.groups.push(group);
    moveBookmarkInWorkspace(workspace, "two", category.id, group.id);
    moveBookmarkInWorkspace(workspace, "three", category.id, group.id);
    category.rootOrder = ["one", group.id, "four"];

    expect(dissolveGroupInCategory(category, group.id)).toBe(true);
    expect(getCategoryRootOrder(category)).toEqual([
      "one",
      "two",
      "three",
      "four",
    ]);
    expect(category.groups).toEqual([]);
  });
});
