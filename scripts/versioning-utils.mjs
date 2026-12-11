export function assertChromeProductionVersion(version, label = "version") {
  const parts = typeof version === "string" ? version.split(".") : [];
  if (
    parts.length !== 3 ||
    parts.some(
      (part) =>
        !/^(0|[1-9]\d*)$/.test(part) ||
        Number(part) < 0 ||
        Number(part) > 65_535,
    )
  ) {
    throw new Error(
      `${label} must contain exactly three integers from 0 to 65535; received ${version}`,
    );
  }
}

export function nextChromePatchVersion(version) {
  assertChromeProductionVersion(version, "Chrome Web Store version");
  const [major, minor, patch] = version.split(".").map(Number);
  if (patch >= 65_535) {
    throw new Error(
      `Chrome Web Store patch version is exhausted for ${version}; increment the minor version explicitly`,
    );
  }
  return `${major}.${minor}.${patch + 1}`;
}
