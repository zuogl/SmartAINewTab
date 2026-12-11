#!/usr/bin/env node

import { spawn } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { nextChromePatchVersion } from "./versioning-utils.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packagePath = path.join(root, "package.json");
const lockPath = path.join(root, "package-lock.json");
const developmentBuildPath = path.join(root, "development-build.json");
const originalPackageText = await readFile(packagePath, "utf8");
const originalLockText = await readFile(lockPath, "utf8");
const originalDevelopmentBuildText = await readFile(
  developmentBuildPath,
  "utf8",
);

const packageDocument = JSON.parse(originalPackageText);
const lockDocument = JSON.parse(originalLockText);
if (
  lockDocument.version !== packageDocument.version ||
  lockDocument.packages?.[""]?.version !== packageDocument.version
) {
  throw new Error(
    "Refusing to prepare a production package because package.json and package-lock.json versions differ",
  );
}

const previousVersion = packageDocument.version;
const nextVersion = nextChromePatchVersion(previousVersion);
packageDocument.version = nextVersion;
lockDocument.version = nextVersion;
lockDocument.packages[""].version = nextVersion;

let versionFilesChanged = false;
try {
  versionFilesChanged = true;
  await writeJson(packagePath, packageDocument);
  await writeJson(lockPath, lockDocument);
  await writeJson(developmentBuildPath, {
    baseVersion: nextVersion,
    build: 0,
  });

  await run(process.execPath, ["scripts/build-cws-submission.mjs"]);
  console.log(
    `Chrome Web Store production version advanced: ${previousVersion} -> ${nextVersion}`,
  );
  console.log(
    `The next local release will start at ${nextVersion}-dev.1`,
  );
} catch (error) {
  if (versionFilesChanged) {
    await Promise.all([
      writeFile(packagePath, originalPackageText, "utf8"),
      writeFile(lockPath, originalLockText, "utf8"),
      writeFile(
        developmentBuildPath,
        originalDevelopmentBuildText,
        "utf8",
      ),
    ]);
  }
  throw error;
}

async function writeJson(filePath, value) {
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      env: process.env,
      stdio: "inherit",
    });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(
        new Error(
          `${command} ${args.join(" ")} failed${signal ? ` with signal ${signal}` : ` with exit ${code}`}`,
        ),
      );
    });
  });
}
