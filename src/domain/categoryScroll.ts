export type CategoryScrollDirection = "previous" | "next";

export interface CategoryBoundaryIntentState {
  direction: CategoryScrollDirection;
  lastEventAt: number;
  accumulatedDelta: number;
  eventCount: number;
}

export interface CategoryBoundaryIntentResult {
  state: CategoryBoundaryIntentState;
  confirmed: boolean;
}

export const CATEGORY_BOUNDARY_CONFIRM_DELTA = 240;
export const CATEGORY_WHEEL_GESTURE_IDLE_MS = 260;
const CATEGORY_BOUNDARY_RESET_MS = 1_200;

export interface VerticalBounds {
  top: number;
  bottom: number;
}

export function categoryBoundaryDirection(
  section: VerticalBounds,
  viewport: VerticalBounds,
  deltaY: number,
  threshold = 2,
): CategoryScrollDirection | undefined {
  if (deltaY > 0 && section.bottom <= viewport.bottom + threshold) {
    return "next";
  }
  if (deltaY < 0 && section.top >= viewport.top - threshold) {
    return "previous";
  }
  return undefined;
}

export function adjacentCategoryId(
  categoryIds: string[],
  activeCategoryId: string,
  direction: CategoryScrollDirection,
): string | undefined {
  const activeIndex = categoryIds.indexOf(activeCategoryId);
  if (activeIndex < 0) return undefined;
  const targetIndex = activeIndex + (direction === "next" ? 1 : -1);
  return categoryIds[targetIndex];
}

export function advanceCategoryBoundaryIntent(
  current: CategoryBoundaryIntentState | undefined,
  direction: CategoryScrollDirection,
  deltaY: number,
  now: number,
  confirmDelta = CATEGORY_BOUNDARY_CONFIRM_DELTA,
): CategoryBoundaryIntentResult {
  const magnitude = Math.abs(deltaY);
  const startsNewIntent =
    !current ||
    current.direction !== direction ||
    now - current.lastEventAt > CATEGORY_BOUNDARY_RESET_MS;
  if (startsNewIntent) {
    const state: CategoryBoundaryIntentState = {
      direction,
      lastEventAt: now,
      accumulatedDelta: magnitude,
      eventCount: 1,
    };
    return {
      state,
      confirmed: false,
    };
  }

  const accumulatedDelta = current.accumulatedDelta + magnitude;
  const state: CategoryBoundaryIntentState = {
    direction,
    lastEventAt: now,
    accumulatedDelta,
    eventCount: current.eventCount + 1,
  };
  return {
    state,
    confirmed: state.eventCount >= 2 && accumulatedDelta >= confirmDelta,
  };
}
