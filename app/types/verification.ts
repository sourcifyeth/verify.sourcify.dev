export type Language = "solidity" | "vyper" | "fe";

// Compilers for Solidity. The server selects Solar by the compiler version.
export type SolidityCompiler = "solc" | "solar";

// Verification method IDs
export type VerificationMethod = "single-file" | "multiple-files" | "std-json" | "metadata-json" | "build-info";

// Framework method IDs
export type FrameworkVerificationMethod = "hardhat" | "foundry";

// Combined type for selectedMethod that includes both verification and framework methods
export type SelectedMethod = VerificationMethod | FrameworkVerificationMethod;

// Method objects with full details
export interface VerificationMethodObject {
  id: VerificationMethod;
  title: string;
  description: string;
  warning?: React.ReactNode;
}

export interface FrameworkMethodObject {
  id: FrameworkVerificationMethod;
  title: string;
  description: string;
  icon: string;
}

export interface VerificationMethods {
  solidity: VerificationMethodObject[];
  vyper: VerificationMethodObject[];
  fe: VerificationMethodObject[];
}

export interface FrameworkMessages {
  [key: string]: () => React.ReactNode;
}

export interface BuildInfoParseResult {
  isValid: boolean;
  error?: string;
  standardJson?: any;
  compilerVersion?: string;
}

export interface VerifiedContractMinimal {
  match: string;
  creationMatch: string;
  runtimeMatch: string;
  chainId: string;
  address: string;
  verifiedAt: string;
  matchId: string;
}

export interface AllChainsResponse {
  results: VerifiedContractMinimal[];
}

export interface SubmissionResult {
  success: boolean;
  verificationId?: string;
  error?: string;
  isEtherscanSubmission?: boolean;
}
