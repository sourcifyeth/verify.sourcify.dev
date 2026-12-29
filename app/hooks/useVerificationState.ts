import { useState } from "react";
import { isSolarVersion } from "../utils/solarVersion";
import type { Language, SolidityCompiler, SubmissionResult, SelectedMethod } from "../types/verification";

export function useVerificationState() {
  const [selectedChainId, setSelectedChainId] = useState<string>("");
  const [contractAddress, setContractAddress] = useState<string>("");
  const [selectedLanguage, setSelectedLanguage] = useState<Language | null>(null);
  const [solidityCompiler, setSolidityCompiler] = useState<SolidityCompiler>("solc");
  const [selectedMethod, setSelectedMethod] = useState<SelectedMethod | "">("");
  const [selectedCompilerVersion, setSelectedCompilerVersion] = useState<string>("");
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [metadataFile, setMetadataFile] = useState<File | null>(null);
  const [evmVersion, setEvmVersion] = useState<string>("");
  const [optimizerEnabled, setOptimizerEnabled] = useState<boolean>(false);
  const [optimizerRuns, setOptimizerRuns] = useState<number>(200);
  const [contractIdentifier, setContractIdentifier] = useState<string>("");
  const [creationTransactionHash, setCreationTransactionHash] = useState<string>("");

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<SubmissionResult | null>(null);

  const handleChainIdChange = (value: string) => {
    setSelectedChainId(value);
  };

  const handleContractAddressChange = (value: string) => {
    setContractAddress(value);
  };

  const handleLanguageSelect = (language: Language) => {
    setSelectedLanguage(language);
    setSolidityCompiler("solc"); // Reset Solidity compiler when language changes
    setSelectedMethod(""); // Reset method when language changes
    setSelectedCompilerVersion(""); // Reset compiler version when language changes
    setUploadedFiles([]); // Reset files when language changes
    setMetadataFile(null); // Reset metadata file when language changes
    setEvmVersion(""); // Reset EVM version when language changes
    setOptimizerEnabled(false); // Reset optimizer when language changes
    setOptimizerRuns(200); // Reset optimizer runs when language changes
    setContractIdentifier(""); // Reset contract identifier when language changes
  };

  const handleSolidityCompilerSelect = (compiler: SolidityCompiler) => {
    if (compiler === solidityCompiler) return;
    setSolidityCompiler(compiler);
    setSelectedCompilerVersion(""); // The version lists of the compilers differ
    // The server does not support Solar on the metadata.json endpoint
    if (compiler === "solar" && selectedMethod === "metadata-json") {
      handleMethodSelect("");
    }
  };

  const handleMethodSelect = (method: SelectedMethod | "") => {
    setSelectedMethod(method);
    setSelectedCompilerVersion(""); // Reset compiler version when method changes
    setUploadedFiles([]); // Reset files when method changes
    setMetadataFile(null); // Reset metadata file when method changes
  };

  const handleCompilerVersionSelect = (version: string) => {
    setSelectedCompilerVersion(version);
  };

  // Selects the version from a build-info file together with the compiler that it belongs to
  const handleImportedCompilerVersion = (version: string) => {
    setSolidityCompiler(isSolarVersion(version) ? "solar" : "solc");
    setSelectedCompilerVersion(version);
  };

  const handleFilesChange = (files: File[]) => {
    setUploadedFiles(files);
  };

  const handleEvmVersionChange = (version: string) => {
    setEvmVersion(version);
  };

  const handleOptimizerEnabledChange = (enabled: boolean) => {
    setOptimizerEnabled(enabled);
  };

  const handleOptimizerRunsChange = (runs: number) => {
    setOptimizerRuns(runs);
  };

  const handleContractIdentifierChange = (identifier: string) => {
    setContractIdentifier(identifier);
  };

  const handleCreationTransactionHashChange = (hash: string) => {
    setCreationTransactionHash(hash);
  };

  const handleMetadataFileChange = (files: (File | null)[]) => {
    if (files.length > 0) {
      setMetadataFile(files[0]);
    } else {
      setMetadataFile(null);
    }
  };

  return {
    selectedChainId,
    contractAddress,
    selectedLanguage,
    solidityCompiler,
    selectedMethod,
    selectedCompilerVersion,
    uploadedFiles,
    metadataFile,
    evmVersion,
    optimizerEnabled,
    optimizerRuns,
    contractIdentifier,
    creationTransactionHash,
    handleChainIdChange,
    handleContractAddressChange,
    handleLanguageSelect,
    handleSolidityCompilerSelect,
    handleMethodSelect,
    handleCompilerVersionSelect,
    handleImportedCompilerVersion,
    handleFilesChange,
    handleMetadataFileChange,
    handleEvmVersionChange,
    handleOptimizerEnabledChange,
    handleOptimizerRunsChange,
    handleContractIdentifierChange,
    handleCreationTransactionHashChange,
    isSubmitting,
    setIsSubmitting,
    submissionResult,
    setSubmissionResult,
  };
}
