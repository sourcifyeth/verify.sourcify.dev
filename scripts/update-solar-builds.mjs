// Finds the Solar builds that Sourcify can verify with and writes the files to publish in the
// solar-dev-binary bucket. .github/workflows/update-solar-builds.yml runs it and uploads the files:
//
//   <out>/list.json   the versions that the compiler picker shows
//   <out>/solar/*     builds that are not a Solar release. The Sourcify server downloads them from the bucket.
//
// Solar publishes no list with its full versions (<solc>+commit.<sha8>.solar.<version>). Only the binary
// reports the full version, so this script downloads each new release and runs it.
//
// Usage: node scripts/update-solar-builds.mjs <out> [--all]
//   --all  checks all releases again and publishes the result, also if the list did not change
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const LIST_URL = "https://storage.googleapis.com/solar-dev-binary/list.json";
// The static build, which the Sourcify server runs
const PLATFORM = "x86_64-unknown-linux-musl";
const VERSION_REGEX = /^\d+\.\d+\.\d+\+commit\.([0-9a-f]{8})\.solar\.(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/;

const SOLAR = {
  repo: "paradigmxyz/solar",
  // The first release that the Sourcify server supports
  minTag: "v0.3.0",
  asset: () => `solar-${PLATFORM}.tar.gz`,
  binary: `solar-${PLATFORM}/solar`,
};

const FOUNDRY = {
  repo: "foundry-rs/foundry",
  // The first release that ships a solar binary
  minTag: "v1.9.0",
  asset: (tag) => `foundry_${tag}_alpine_amd64.tar.gz`,
  binary: "solar",
};

// Solar goes first, because addBuild compares the Foundry builds with the Solar releases
export const SOURCES = [SOLAR, FOUNDRY];

/** Compares x.y.z versions, with or without a v prefix. A prerelease sorts before its release. */
export function compareVersions(a, b) {
  const parse = (version) => {
    const [core, ...suffix] = version.replace(/^v/, "").split("-");
    return [...core.split(".").map(Number), suffix.length ? 0 : 1];
  };
  const [left, right] = [parse(a), parse(b)];
  const i = left.findIndex((part, index) => part !== right[index]);
  return i === -1 ? 0 : left[i] - right[i];
}

/** Returns the stable releases of a source that the list does not cover yet, oldest first. */
export function findNewReleases(source, releases, checkedReleases) {
  return releases
    .filter(({ draft, prerelease, tag_name }) => !draft && !prerelease && /^v\d+\.\d+\.\d+$/.test(tag_name))
    .filter(({ tag_name }) => compareVersions(tag_name, source.minTag) >= 0)
    .filter(({ tag_name }) => !checkedReleases.includes(`${source.repo}@${tag_name}`))
    .sort((a, b) => compareVersions(a.tag_name, b.tag_name));
}

/** Reads the full version from the output of `SOLC_WRAPPER=1 solar --version`. */
export function parseVersionOutput(output) {
  const version = /^Version: (\S+)$/m.exec(output)?.[1];
  const match = version && VERSION_REGEX.exec(version);
  if (!match) throw new Error(`Unexpected Solar version output: ${JSON.stringify(output)}`);
  return { version, commit: match[1], solarVersion: match[2] };
}

/** The file name under which the Sourcify server looks for a build that is not a release. */
export function bucketFileName({ solarVersion, commit }) {
  return `solar-${PLATFORM}-v${solarVersion}+commit.${commit}`;
}

/** Adds a build found in a release to the list, newest first. */
export function addBuild(list, source, tag, build) {
  const isDevelopmentBuild = build.solarVersion.includes("-");
  const builds = [...list.builds];
  if (!builds.some(({ version }) => version === build.version)) {
    // The server downloads a version without a suffix from the Solar releases, where this build is missing
    if (!isDevelopmentBuild && source !== SOLAR) {
      throw new Error(`${build.version} is not a Solar release, so the server cannot compile with it`);
    }
    builds.push({ version: build.version, ...(isDevelopmentBuild && { foundryRelease: tag }) });
  }
  const solarVersion = ({ version }) => version.split(".solar.")[1];
  return {
    // The sort is stable, so of two builds with one Solar version the older one stays first
    builds: builds.sort((a, b) => compareVersions(solarVersion(b), solarVersion(a))),
    checkedReleases: [...new Set([...list.checkedReleases, `${source.repo}@${tag}`])],
  };
}

async function get(url, headers) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(5 * 60 * 1000) });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response;
}

async function fetchPublishedList() {
  // The query string skips the CDN cache
  const response = await fetch(`${LIST_URL}?t=${Date.now()}`);
  if (response.status === 404) return { builds: [], checkedReleases: [] };
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${LIST_URL}`);
  return response.json();
}

async function downloadBinary(source, release, dir) {
  const name = source.asset(release.tag_name);
  const asset = release.assets.find((candidate) => candidate.name === name);
  if (!asset) throw new Error(`The release has no asset ${name}`);
  const archive = Buffer.from(await (await get(asset.browser_download_url)).arrayBuffer());
  const digest = `sha256:${createHash("sha256").update(archive).digest("hex")}`;
  if (digest !== asset.digest) throw new Error(`${name} has the digest ${digest}, expected ${asset.digest}`);
  const archivePath = path.join(dir, "archive.tar.gz");
  writeFileSync(archivePath, archive);
  execFileSync("tar", ["-xzf", archivePath, "-C", dir, source.binary]);
  return path.join(dir, source.binary);
}

function readVersion(binary) {
  // Only this variable, so the binary does not get the environment of the workflow
  const env = { SOLC_WRAPPER: "1" };
  return parseVersionOutput(execFileSync(binary, ["--version"], { env, encoding: "utf8", timeout: 30_000 }));
}

async function main() {
  const [out] = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
  if (!out) throw new Error("Usage: node scripts/update-solar-builds.mjs <out> [--all]");
  mkdirSync(path.join(out, "solar"), { recursive: true });

  const published = await fetchPublishedList();
  const checkAll = process.argv.includes("--all");
  let list = checkAll ? { ...published, checkedReleases: [] } : published;
  const headers = process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : undefined;
  let failed = false;

  for (const source of SOURCES) {
    // Foundry also publishes a nightly release each day, 100 releases go back about 3 months
    const response = await get(`https://api.github.com/repos/${source.repo}/releases?per_page=100`, headers);
    for (const release of findNewReleases(source, await response.json(), list.checkedReleases)) {
      const name = `${source.repo}@${release.tag_name}`;
      const dir = mkdtempSync(path.join(tmpdir(), "solar-build-"));
      try {
        const binary = await downloadBinary(source, release, dir);
        const build = readVersion(binary);
        const isDevelopmentBuild = build.solarVersion.includes("-");
        list = addBuild(list, source, release.tag_name, build);
        if (isDevelopmentBuild) copyFileSync(binary, path.join(out, "solar", bucketFileName(build)));
        console.log(`${name}: ${build.version}${isDevelopmentBuild ? " (needs a copy in the bucket)" : ""}`);
      } catch (error) {
        // Not marked as checked, so the next run tries it again. The other releases still go through.
        failed = true;
        console.log(`::error::${name}: ${error.message}`);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  }

  const publish = checkAll || JSON.stringify(list) !== JSON.stringify(published);
  writeFileSync(path.join(out, "list.json"), `${JSON.stringify(list, null, 2)}\n`);
  console.log(publish ? readFileSync(path.join(out, "list.json"), "utf8") : "No new builds");
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `publish=${publish}\nfailed=${failed}\n`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
