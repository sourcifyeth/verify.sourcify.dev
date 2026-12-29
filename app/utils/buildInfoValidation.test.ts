import { describe, expect, it } from "vitest";
import { parseBuildInfoFile } from "./buildInfoValidation";

const solcVersions = ["0.8.39+commit.ce47f2c8", "0.8.38+commit.1835d247", "0.8.3+commit.8d00100c", "0.5.11+commit.22be8592", "0.5.11+commit.c082d0b4"].map((version) => ({
  version,
  filename: `soljson-v${version}.js`,
  isNightly: false,
}));

const vyperVersions = ["0.4.3+commit.bff19ea2", "0.4.0+commit.e9db8d9f", "0.3.10+commit.91361694"].map(
  (longVersion) => ({ version: longVersion.split("+")[0], longVersion, isPrerelease: false })
);

const parse = (
  solcLongVersion: string,
  language = "Solidity",
  versions: Parameters<typeof parseBuildInfoFile>[1] = solcVersions
) =>
  parseBuildInfoFile(
    JSON.stringify({
      solcVersion: solcLongVersion.split("+")[0],
      solcLongVersion,
      input: { language, sources: {}, settings: {}, version: "0.8.38", basePath: "/project" },
    }),
    versions
  );

describe("parseBuildInfoFile", () => {
  it.each([
    "0.8.39+commit.a849fe3d.solar.0.3.1",
    "0.8.38+commit.a2b44354.solar.0.3.0-dev",
    // Not in any list, e.g. the user built Solar
    "0.8.40+commit.12345678.solar.0.4.0-dev",
  ])("keeps the Solar version %s", (version) => {
    expect(parse(version)).toMatchObject({ isValid: true, compilerVersion: version });
  });

  it("does not select solc for a Solar version that the server does not support", () => {
    expect(parse("0.8.38+commit.d83529b.solar.0.2.0")).toMatchObject({ isValid: false });
  });

  it("still selects solc versions", () => {
    expect(parse("0.8.38+commit.1835d247").compilerVersion).toBe("0.8.38+commit.1835d247");
    // Forge adds the platform of a native solc
    expect(parse("0.8.39+commit.ce47f2c8.Linux.gcc").compilerVersion).toBe("0.8.39+commit.ce47f2c8");
    // Two builds of one version
    expect(parse("0.5.11+commit.c082d0b4.Linux.gcc").compilerVersion).toBe("0.5.11+commit.c082d0b4");
    // 0.8.39 also starts with 0.8.3
    expect(parse("0.8.3+commit.8d00100c.Linux.gcc").compilerVersion).toBe("0.8.3+commit.8d00100c");
  });

  it.each([
    ["0.4.0+commit.e9db8d9f", "0.4.0+commit.e9db8d9f"],
    // Only the short version
    ["0.4.0", "0.4.0+commit.e9db8d9f"],
    ["0.3.10+commit.91361694.Linux.gcc", "0.3.10+commit.91361694"],
  ])("selects the full Vyper version for %s", (version, expected) => {
    expect(parse(version, "Vyper", vyperVersions)).toMatchObject({ isValid: true, compilerVersion: expected });
  });

  it("passes on only the fields of the standard JSON input", () => {
    const { standardJson } = parse("0.8.39+commit.a849fe3d.solar.0.3.1");
    expect(standardJson).toEqual({ language: "Solidity", sources: {}, settings: {} });
  });
});
