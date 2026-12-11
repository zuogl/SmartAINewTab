export type BookmarkDropIntent = "before" | "after" | "group";

export interface DropPoint {
  x: number;
  y: number;
}

export interface DropRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface BookmarkDropIntentOptions {
  canCreateGroup: boolean;
  centerHoverMs?: number;
  groupDwellMs?: number;
  previousIntent?: BookmarkDropIntent;
}

export const BOOKMARK_GROUP_DWELL_MS = 0;

export function resolveBookmarkDropIntent(
  rect: DropRect,
  point: DropPoint,
  options: BookmarkDropIntentOptions,
): BookmarkDropIntent {
  const centerX = rect.left + rect.width / 2;
  const reorderIntent = point.x < centerX ? "before" : "after";
  if (!options.canCreateGroup) return reorderIntent;

  const iconSize = Math.min(78, rect.width, rect.height);
  const enterHalfWidth = Math.min(28, rect.width * 0.26, iconSize * 0.36);
  const isKeepingGroup = options.previousIntent === "group";
  const halfWidth = isKeepingGroup
    ? Math.min(35, rect.width * 0.33, enterHalfWidth + 6)
    : enterHalfWidth;
  const topMargin = isKeepingGroup ? 12 : 6;
  const bottomMargin = isKeepingGroup ? 14 : 8;

  const insideGroupHorizontal = Math.abs(point.x - centerX) <= halfWidth;
  const insideGroupVertical =
    point.y >= rect.top - topMargin &&
    point.y <= rect.top + iconSize + bottomMargin;

  if (!insideGroupHorizontal || !insideGroupVertical) {
    return reorderIntent;
  }

  const dwellMs = options.groupDwellMs ?? BOOKMARK_GROUP_DWELL_MS;
  const centerHoverMs = options.centerHoverMs ?? dwellMs;
  return centerHoverMs >= dwellMs ? "group" : reorderIntent;
}

export function isBookmarkGroupCenter(
  rect: DropRect,
  point: DropPoint,
  previousIntent?: BookmarkDropIntent,
): boolean {
  return resolveBookmarkDropIntent(rect, point, {
    canCreateGroup: true,
    centerHoverMs: BOOKMARK_GROUP_DWELL_MS,
    previousIntent,
  }) === "group";
}
