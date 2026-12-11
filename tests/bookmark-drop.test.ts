import { describe, expect, it } from "vitest";
import {
  BOOKMARK_GROUP_DWELL_MS,
  resolveBookmarkDropIntent,
} from "@/domain/bookmarkDrop";

const rect = { left: 0, top: 0, width: 120, height: 120 };

describe("bookmark drop intent", () => {
  it("uses the outer side corridors for unambiguous before/after sorting", () => {
    expect(
      resolveBookmarkDropIntent(rect, { x: 18, y: 40 }, {
        canCreateGroup: true,
        centerHoverMs: 2_000,
      }),
    ).toBe("before");
    expect(
      resolveBookmarkDropIntent(rect, { x: 104, y: 40 }, {
        canCreateGroup: true,
        centerHoverMs: 2_000,
      }),
    ).toBe("after");
    // Dragging below the icon face across the title row falls back to reorder.
    expect(
      resolveBookmarkDropIntent(rect, { x: 60, y: 108 }, {
        canCreateGroup: true,
      }),
    ).toBe("after");
  });

  it("activates group creation immediately on the icon center and stabilizes with spatial hysteresis", () => {
    expect(BOOKMARK_GROUP_DWELL_MS).toBe(0);
    const center = { x: 60, y: 39 };
    expect(
      resolveBookmarkDropIntent(rect, center, {
        canCreateGroup: true,
        centerHoverMs: 0,
      }),
    ).toBe("group");

    // Near the outer boundary of the icon face: entering from outside stays reorder,
    // while already-active group intent holds steady to prevent release jitter.
    const boundaryPoint = { x: 91, y: 39 };
    expect(
      resolveBookmarkDropIntent(rect, boundaryPoint, {
        canCreateGroup: true,
        previousIntent: "after",
      }),
    ).toBe("after");
    expect(
      resolveBookmarkDropIntent(rect, boundaryPoint, {
        canCreateGroup: true,
        previousIntent: "group",
      }),
    ).toBe("group");

    // Explicit custom dwell threshold remains honored when specified.
    expect(
      resolveBookmarkDropIntent(rect, center, {
        canCreateGroup: true,
        centerHoverMs: 100,
        groupDwellMs: 300,
      }),
    ).toBe("after");
  });

  it("never creates nested groups for bookmarks already inside a group", () => {
    expect(
      resolveBookmarkDropIntent(rect, { x: 60, y: 39 }, {
        canCreateGroup: false,
        centerHoverMs: 5_000,
      }),
    ).toBe("after");
    expect(
      resolveBookmarkDropIntent(rect, { x: 55, y: 39 }, {
        canCreateGroup: false,
        previousIntent: "group",
      }),
    ).toBe("before");
  });
});
