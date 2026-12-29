import React, { useState } from "react";
import { useCompilerVersions } from "../../contexts/CompilerVersionsContext";
import type { SolidityVersion, VyperVersion, FeVersion, SolarVersion } from "../../contexts/CompilerVersionsContext";
import type { Language, SelectedMethod, SolidityCompiler } from "../../types/verification";

interface CompilerSelectorProps {
  language: Language | null;
  solidityCompiler: SolidityCompiler;
  selectedMethod: SelectedMethod | "";
  selectedVersion?: string;
  onVersionSelect: (version: string) => void;
}

export default function CompilerSelector({
  language,
  solidityCompiler,
  selectedMethod,
  selectedVersion,
  onVersionSelect,
}: CompilerSelectorProps) {
  const {
    solidityVersions,
    officialSolidityVersions,
    vyperVersions,
    officialVyperVersions,
    feVersions,
    officialFeVersions,
    solarVersions,
    isSolidityLoading,
    isSolarLoading,
    isVyperLoading,
    isFeLoading,
    solidityError,
    solarError,
    vyperError,
    feError,
  } = useCompilerVersions();

  const [showNightlyBuilds, setShowNightlyBuilds] = useState(false);
  const [showPrereleases, setShowPrereleases] = useState(language === "fe");

  // Don't show if language is null or if using metadata/framework methods
  if (!language || !selectedMethod) {
    return null;
  }

  if (
    selectedMethod === "metadata-json" ||
    selectedMethod === "hardhat" ||
    selectedMethod === "foundry"
  ) {
    return null;
  }

  const isSolar = language === "solidity" && solidityCompiler === "solar";
  // A version from a build-info file does not need the list
  const isLoading = isSolar ? isSolarLoading && !selectedVersion : language === "solidity" ? isSolidityLoading : language === "vyper" ? isVyperLoading : isFeLoading;
  const compilerError = isSolar ? (selectedVersion ? null : solarError) : language === "solidity" ? solidityError : language === "vyper" ? vyperError : feError;

  if (isLoading) {
    return (
      <div>
        <label className="block text-base font-semibold text-gray-900 mb-2">Compiler Version</label>
        <div className="flex items-center space-x-2">
          <div className="w-5 h-5 border-2 border-cerulean-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm text-gray-500">Loading compiler versions...</span>
        </div>
      </div>
    );
  }

  if (compilerError) {
    return (
      <div>
        <label className="block text-base font-semibold text-gray-900 mb-2">Compiler Version</label>
        <div className="p-3 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm text-red-800">{compilerError}</p>
        </div>
      </div>
    );
  }

  const getVersionsToShow = () => {
    if (isSolar) {
      // A build-info file can name a build that is not in the list, keep it visible
      const isListed = !selectedVersion || solarVersions.some(({ version }) => version === selectedVersion);
      return isListed ? solarVersions : [{ version: selectedVersion }, ...solarVersions];
    } else if (language === "solidity") {
      return showNightlyBuilds ? solidityVersions : officialSolidityVersions;
    } else if (language === "vyper") {
      return showPrereleases ? vyperVersions : officialVyperVersions;
    } else {
      return feVersions;
    }
  };

  const versionsToShow = getVersionsToShow();

  const formatVersionForDisplay = (version: SolidityVersion | VyperVersion | FeVersion | SolarVersion) => {
    if (isSolar) {
      const { version: name, foundryRelease } = version as SolarVersion;
      return foundryRelease ? `${name} (development build, Foundry ${foundryRelease})` : name;
    } else if (language === "solidity") {
      return (version as SolidityVersion).version;
    } else if (language === "vyper") {
      return (version as VyperVersion).longVersion;
    } else {
      return (version as FeVersion).version;
    }
  };

  const getVersionValue = (version: SolidityVersion | VyperVersion | FeVersion | SolarVersion) => {
    if (language === "solidity") {
      return (version as SolidityVersion).version;
    } else if (language === "vyper") {
      return (version as VyperVersion).longVersion;
    } else {
      return (version as FeVersion).version;
    }
  };

  return (
    <div>
      <label htmlFor="compilerVersion" className="block text-base font-semibold text-gray-900 mb-2">
        Compiler Version
      </label>
      <div className="space-y-3">
        <div className="relative">
          <select
            id="compilerVersion"
            value={selectedVersion || ""}
            onChange={(e) => onVersionSelect(e.target.value)}
            className="w-full appearance-none border border-gray-300 rounded-md px-3 py-2 bg-white hover:border-cerulean-blue-300 focus:outline-none focus:ring-2 focus:ring-cerulean-blue-500 focus:border-cerulean-blue-500 shadow-sm text-gray-900"
          >
            <option value="">Select compiler version</option>
            {versionsToShow.map((version) => (
              <option key={getVersionValue(version)} value={getVersionValue(version)}>
                {formatVersionForDisplay(version)}
              </option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
            <svg
              className="w-5 h-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {language !== "fe" && !isSolar && (
          <div className="flex items-center">
            <input
              type="checkbox"
              id={`show${language === "solidity" ? "Nightly" : "Prerelease"}`}
              checked={language === "solidity" ? showNightlyBuilds : showPrereleases}
              onChange={(e) => {
                if (language === "solidity") {
                  setShowNightlyBuilds(e.target.checked);
                } else {
                  setShowPrereleases(e.target.checked);
                }
              }}
              className="h-4 w-4 text-cerulean-blue-600 focus:ring-cerulean-blue-500 border-gray-300 rounded"
            />
            <label
              htmlFor={`show${language === "solidity" ? "Nightly" : "Prerelease"}`}
              className="ml-2 block text-sm text-gray-700"
            >
              {language === "solidity" ? "Show nightly builds" : "Show alpha/prereleases"}
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
