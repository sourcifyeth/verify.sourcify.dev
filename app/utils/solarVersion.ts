// Solar reports a solc-compatible version: <solc>+commit.<sha8>.solar.<solar version>
// Same rule as `parseSolarVersion` in @ethereum-sourcify/compilers-types, which the server uses.
const SOLAR_VERSION_REGEX = /^\d+\.\d+\.\d+\+commit\.[0-9a-f]{8}\.solar\.\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/** True for a version that makes the server compile with Solar, e.g. 0.8.38+commit.e7a91fc7.solar.0.3.0 */
export function isSolarVersion(version: string): boolean {
  return SOLAR_VERSION_REGEX.test(version);
}

/** True for any version that names Solar, including old formats that the server does not support */
export function namesSolar(version: string): boolean {
  return version.includes(".solar.");
}
