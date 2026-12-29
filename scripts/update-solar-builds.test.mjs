import { describe, expect, it } from "vitest";
import {
  SOURCES,
  addBuild,
  bucketFileName,
  compareVersions,
  findNewReleases,
  parseVersionOutput,
} from "./update-solar-builds.mjs";

const [solar, foundry] = SOURCES;
const output = (version) => `the Solidity compiler\nVersion: ${version}\n`;
const release = (tag_name, extra) => ({ tag_name, draft: false, prerelease: false, ...extra });
const empty = { builds: [], checkedReleases: [] };

describe("findNewReleases", () => {
  it("skips old, checked, nightly, draft and prerelease releases", () => {
    const releases = [
      release("nightly-50d75f19", { prerelease: true }),
      release("v1.12.0", { draft: true }),
      release("v1.11.0"),
      release("v1.10.0"),
      release("v1.9.0"),
      release("v1.8.7"),
    ];
    const found = findNewReleases(foundry, releases, ["foundry-rs/foundry@v1.10.0", "paradigmxyz/solar@v1.11.0"]);
    expect(found.map(({ tag_name }) => tag_name)).toEqual(["v1.9.0", "v1.11.0"]);
  });
});

describe("parseVersionOutput", () => {
  it("reads a release and a development build", () => {
    expect(parseVersionOutput(output("0.8.39+commit.a849fe3d.solar.0.3.1"))).toEqual({
      version: "0.8.39+commit.a849fe3d.solar.0.3.1",
      commit: "a849fe3d",
      solarVersion: "0.3.1",
    });
    expect(parseVersionOutput(output("0.8.38+commit.a2b44354.solar.0.3.0-dev")).solarVersion).toBe("0.3.0-dev");
  });

  it("rejects versions that the server does not support", () => {
    expect(() => parseVersionOutput(output("0.8.36+commit.d83529b.solar.0.2.0"))).toThrow();
    expect(() => parseVersionOutput(output("0.8.38+commit.1835d247"))).toThrow();
    expect(() => parseVersionOutput("solar 0.3.1+commit.a849fe3d")).toThrow();
  });
});

describe("bucketFileName", () => {
  it("matches the name of the copy that the server downloads", () => {
    const build = parseVersionOutput(output("0.8.38+commit.a2b44354.solar.0.3.0-dev"));
    expect(bucketFileName(build)).toBe("solar-x86_64-unknown-linux-musl-v0.3.0-dev+commit.a2b44354");
  });
});

describe("addBuild", () => {
  const add = (list, [source, tag, version]) => addBuild(list, source, tag, parseVersionOutput(output(version)));

  it("lists each build once, newest first, and labels development builds", () => {
    const list = [
      [solar, "v0.3.0", "0.8.38+commit.e7a91fc7.solar.0.3.0"],
      [solar, "v0.3.1", "0.8.39+commit.a849fe3d.solar.0.3.1"],
      [foundry, "v1.9.0", "0.8.38+commit.a2b44354.solar.0.3.0-dev"],
      [foundry, "v1.10.1", "0.8.39+commit.a849fe3d.solar.0.3.1"],
    ].reduce(add, empty);
    expect(list).toEqual({
      builds: [
        { version: "0.8.39+commit.a849fe3d.solar.0.3.1" },
        { version: "0.8.38+commit.e7a91fc7.solar.0.3.0" },
        { version: "0.8.38+commit.a2b44354.solar.0.3.0-dev", foundryRelease: "v1.9.0" },
      ],
      checkedReleases: [
        "paradigmxyz/solar@v0.3.0",
        "paradigmxyz/solar@v0.3.1",
        "foundry-rs/foundry@v1.9.0",
        "foundry-rs/foundry@v1.10.1",
      ],
    });
  });
});

describe("addBuild for a Foundry build that is not a Solar release", () => {
  const list = addBuild(empty, solar, "v0.3.1", parseVersionOutput(output("0.8.39+commit.a849fe3d.solar.0.3.1")));
  const add = (version) => addBuild(list, foundry, "v1.12.0", parseVersionOutput(output(version)));

  it("rejects a version without a suffix, because the server looks for it in the Solar releases", () => {
    // Another commit than the Solar release
    expect(() => add("0.8.39+commit.12345678.solar.0.3.1")).toThrow("not a Solar release");
    expect(() => add("0.8.40+commit.12345678.solar.0.4.0")).toThrow("not a Solar release");
  });

  it("accepts a development build", () => {
    expect(add("0.8.40+commit.12345678.solar.0.4.0-dev").builds[0]).toEqual({
      version: "0.8.40+commit.12345678.solar.0.4.0-dev",
      foundryRelease: "v1.12.0",
    });
  });
});

describe("compareVersions", () => {
  it("compares numbers and puts a prerelease before its release", () => {
    expect(["0.10.0", "0.3.1", "0.3.1-dev", "v0.9.0"].sort(compareVersions)).toEqual([
      "0.3.1-dev",
      "0.3.1",
      "v0.9.0",
      "0.10.0",
    ]);
  });
});
