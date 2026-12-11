import { execFileSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const moduleUrl = pathToFileURL(
  path.resolve(process.cwd(), "scripts/versioning-utils.mjs"),
).href;

function evaluate(expression: string) {
  return execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "--eval",
      `import { nextChromePatchVersion } from ${JSON.stringify(moduleUrl)}; console.log(${expression});`,
    ],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  ).trim();
}

describe("Chrome production versioning", () => {
  it("increments only the patch part for a production package", () => {
    expect(evaluate('nextChromePatchVersion("0.1.1")')).toBe("0.1.2");
    expect(evaluate('nextChromePatchVersion("7.9.41")')).toBe("7.9.42");
  });

  it("rejects invalid or exhausted production versions", () => {
    expect(() => evaluate('nextChromePatchVersion("0.1.1.2")')).toThrow();
    expect(() => evaluate('nextChromePatchVersion("0.1.65535")')).toThrow();
  });
});
