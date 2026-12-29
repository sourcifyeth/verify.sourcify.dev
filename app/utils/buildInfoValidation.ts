import { isSolarVersion, namesSolar } from "./solarVersion";
import type { SolidityVersion, VyperVersion } from "../contexts/CompilerVersionsContext";

interface BuildInfoInput {
  language: string;
  sources: Record<string, { content: string }>;
  settings: any;
  [key: string]: any; // Other fields that will be ignored
}

interface BuildInfoFile {
  solcVersion?: string;
  solcLongVersion?: string;
  input: BuildInfoInput;
  [key: string]: any; // Other fields that will be ignored
}

interface StandardJsonInput {
  language: string;
  sources: Record<string, { content: string }>;
  settings: any;
}

export interface BuildInfoParseResult {
  isValid: boolean;
  error?: string;
  standardJson?: StandardJsonInput;
  compilerVersion?: string;
}

/**
 * Validates that a build-info file has the required structure
 */
export function validateBuildInfoStructure(buildInfo: any): boolean {
  if (!buildInfo || typeof buildInfo !== 'object') {
    return false;
  }

  // Check for required top-level input field
  if (!buildInfo.input || typeof buildInfo.input !== 'object') {
    return false;
  }

  const input = buildInfo.input;

  // Check for required input fields
  if (!input.language || typeof input.language !== 'string') {
    return false;
  }

  if (!input.sources || typeof input.sources !== 'object') {
    return false;
  }

  if (!input.settings || typeof input.settings !== 'object') {
    return false;
  }

  return true;
}

/**
 * Extracts compiler version from build-info file
 * Checks solcLongVersion first, then falls back to solcVersion
 */
export function extractCompilerVersion(
  buildInfo: BuildInfoFile,
  availableVersions: (SolidityVersion | VyperVersion)[]
): string | null {
  // The version of a Vyper entry is the short one, only its longVersion has the commit
  const versions = availableVersions.map((entry) => ("longVersion" in entry ? entry.longVersion : entry.version));

  // Try solcLongVersion first (can be short like "0.8.19" or long like "0.8.19+commit.7dd6d404")
  if (buildInfo.solcLongVersion) {
    const longVersion = buildInfo.solcLongVersion;

    // Forge writes the full Solar version, which the server takes as it is. Do not fall back to
    // solcVersion: it names only the solc version that Solar emulates and would select solc.
    if (namesSolar(longVersion)) {
      return isSolarVersion(longVersion) ? longVersion : null;
    }
    
    // Try to find exact match first, without the platform of a native solc (like ".Linux.gcc")
    const fullVersion = longVersion.replace(/(\+commit\.[0-9a-f]{8})\..*$/, "$1");
    if (versions.includes(fullVersion)) {
      return fullVersion;
    }

    // If longVersion is short (like "0.8.19"), try to find a match with that base version
    if (!longVersion.includes('+commit')) {
      const match = versions.find((version) => version.startsWith(longVersion + '+commit'));
      if (match) {
        return match;
      }
    }
  }

  // Fallback to solcVersion if solcLongVersion not found or not matched
  if (buildInfo.solcVersion) {
    // Compare up to the commit, because 0.8.39 also starts with 0.8.3
    const match = versions.find((version) => version.startsWith(buildInfo.solcVersion + '+commit'));
    if (match) {
      return match;
    }
  }

  return null;
}

/**
 * Extracts standard JSON input from build-info file
 * Only includes language, sources, and settings fields
 */
export function extractStandardJson(buildInfo: BuildInfoFile): StandardJsonInput {
  const input = buildInfo.input;
  
  return {
    language: input.language,
    sources: input.sources,
    settings: input.settings,
  };
}

/**
 * Main function to parse and validate a build-info file
 */
export function parseBuildInfoFile(
  buildInfoContent: string,
  availableVersions: (SolidityVersion | VyperVersion)[]
): BuildInfoParseResult {
  try {
    const buildInfo: BuildInfoFile = JSON.parse(buildInfoContent);
    
    // Validate structure
    if (!validateBuildInfoStructure(buildInfo)) {
      return {
        isValid: false,
        error: "Invalid build-info file structure. Required fields: input.language, input.sources, input.settings",
      };
    }
    
    // Extract compiler version
    const compilerVersion = extractCompilerVersion(buildInfo, availableVersions);
    if (!compilerVersion) {
      return {
        isValid: false,
        error: "Could not match compiler version from build-info file with available versions",
      };
    }
    
    // Extract standard JSON
    const standardJson = extractStandardJson(buildInfo);
    
    return {
      isValid: true,
      standardJson,
      compilerVersion,
    };
  } catch (error) {
    return {
      isValid: false,
      error: "Invalid JSON format in build-info file",
    };
  }
}