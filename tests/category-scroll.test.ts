import { describe, expect, it } from "vitest";
import {
  advanceCategoryBoundaryIntent,
  adjacentCategoryId,
  categoryBoundaryDirection,
} from "@/domain/categoryScroll";

describe("single-category boundary scrolling", () => {
  const viewport = { top: 0, bottom: 900 };

  it("moves forward only after the active category reaches the bottom", () => {
    expect(
      categoryBoundaryDirection({ top: -700, bottom: 1_200 }, viewport, 120),
    ).toBeUndefined();
    expect(
      categoryBoundaryDirection({ top: -900, bottom: 899 }, viewport, 120),
    ).toBe("next");
  });

  it("moves backward only after the active category reaches the top", () => {
    expect(
      categoryBoundaryDirection({ top: -20, bottom: 1_400 }, viewport, -120),
    ).toBeUndefined();
    expect(
      categoryBoundaryDirection({ top: 1, bottom: 901 }, viewport, -120),
    ).toBe("previous");
  });

  it("ignores the opposite wheel direction and zero movement", () => {
    expect(
      categoryBoundaryDirection({ top: 0, bottom: 900 }, viewport, -120),
    ).toBe("previous");
    expect(
      categoryBoundaryDirection({ top: 0, bottom: 900 }, viewport, 120),
    ).toBe("next");
    expect(
      categoryBoundaryDirection({ top: 0, bottom: 900 }, viewport, 0),
    ).toBeUndefined();
  });

  it("selects adjacent categories without wrapping at either end", () => {
    const categoryIds = ["uncategorized", "tools", "learning"];
    expect(adjacentCategoryId(categoryIds, "tools", "previous")).toBe(
      "uncategorized",
    );
    expect(adjacentCategoryId(categoryIds, "tools", "next")).toBe("learning");
    expect(
      adjacentCategoryId(categoryIds, "uncategorized", "previous"),
    ).toBeUndefined();
    expect(
      adjacentCategoryId(categoryIds, "learning", "next"),
    ).toBeUndefined();
    expect(adjacentCategoryId(categoryIds, "missing", "next")).toBeUndefined();
  });

  it("crosses a boundary after enough continuous overflow scrolling", () => {
    const first = advanceCategoryBoundaryIntent(
      undefined,
      "next",
      120,
      1_000,
    );
    expect(first.confirmed).toBe(false);
    expect(first.state).toMatchObject({
      accumulatedDelta: 120,
      eventCount: 1,
    });

    const continued = advanceCategoryBoundaryIntent(
      first.state,
      "next",
      90,
      1_050,
    );
    expect(continued.confirmed).toBe(false);
    expect(continued.state).toMatchObject({
      accumulatedDelta: 210,
      eventCount: 2,
    });

    const confirmed = advanceCategoryBoundaryIntent(
      continued.state,
      "next",
      40,
      1_100,
    );
    expect(confirmed.confirmed).toBe(true);
    expect(confirmed.state.accumulatedDelta).toBe(250);
  });

  it("resets boundary confirmation when the scroll direction changes", () => {
    const first = advanceCategoryBoundaryIntent(
      undefined,
      "next",
      120,
      1_000,
    );
    const reversed = advanceCategoryBoundaryIntent(
      first.state,
      "previous",
      -120,
      1_300,
    );

    expect(reversed.confirmed).toBe(false);
    expect(reversed.state).toMatchObject({
      direction: "previous",
      accumulatedDelta: 120,
      eventCount: 1,
    });
  });

  it("starts a fresh overflow intent after a long pause", () => {
    const first = advanceCategoryBoundaryIntent(
      undefined,
      "next",
      180,
      1_000,
    );
    const restarted = advanceCategoryBoundaryIntent(
      first.state,
      "next",
      180,
      2_300,
    );

    expect(restarted.confirmed).toBe(false);
    expect(restarted.state).toMatchObject({
      accumulatedDelta: 180,
      eventCount: 1,
    });
  });
});
