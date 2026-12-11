import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const styles = readFileSync(
  path.resolve(process.cwd(), "src/styles/main.css"),
  "utf8",
);

describe("workspace responsive layout", () => {
  it("centers the main workspace instead of capping a fixed left offset", () => {
    const baseWorkspaceRule = styles.match(/\.workspace-frame\s*\{([\s\S]*?)\}/)?.[1];

    expect(baseWorkspaceRule).toContain("margin-inline: auto");
    expect(baseWorkspaceRule).not.toContain("margin-left:");
    expect(styles).not.toMatch(
      /@media \(max-width: 1080px\)[\s\S]*?\.workspace-frame\s*\{[^}]*margin-left:/,
    );
  });

  it("aligns the category rail with the same responsive top edge as the workspace", () => {
    const appShellRule = styles.match(/\.app-shell\s*\{([\s\S]*?)\}/)?.[1];
    const timedAppShellRule = styles.match(
      /\.app-shell\.has-home-time\s*\{([\s\S]*?)\}/,
    )?.[1];
    const baseWorkspaceRule = styles.match(
      /\.workspace-frame\s*\{([\s\S]*?)\}/,
    )?.[1];
    const categoryRailRule = styles.match(
      /\.category-rail\s*\{([\s\S]*?)\}/,
    )?.[1];

    expect(appShellRule).toContain(
      "--workspace-top-offset: clamp(126px, 23.45vh, 248px)",
    );
    expect(timedAppShellRule).toContain(
      "--workspace-top-offset: clamp(72px, 12vh, 126px)",
    );
    expect(baseWorkspaceRule).toContain(
      "padding-top: var(--workspace-top-offset)",
    );
    expect(categoryRailRule).toContain("top: var(--workspace-top-offset)");
    expect(categoryRailRule).toContain(
      "height: min(620px, calc(100dvh - var(--workspace-top-offset) - 28px))",
    );
  });
});
