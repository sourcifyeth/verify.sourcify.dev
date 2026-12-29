import type { SolidityCompiler } from "../../types/verification";

interface SolidityCompilerSelectorProps {
  selectedCompiler: SolidityCompiler;
  onCompilerSelect: (compiler: SolidityCompiler) => void;
}

const compilers: { id: SolidityCompiler; title: string }[] = [
  { id: "solc", title: "solc" },
  { id: "solar", title: "Solar" },
];

export default function SolidityCompilerSelector({
  selectedCompiler,
  onCompilerSelect,
}: SolidityCompilerSelectorProps) {
  return (
    <div role="radiogroup" aria-labelledby="solidity-compiler-label">
      <span id="solidity-compiler-label" className="block text-base font-semibold text-gray-900 mb-2">
        Compiler
      </span>
      <div className="flex gap-4">
        {compilers.map(({ id, title }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={selectedCompiler === id}
            onClick={() => onCompilerSelect(id)}
            className={`w-32 px-4 py-2 border-2 rounded-lg text-center text-sm font-medium transition-all duration-200 ${
              selectedCompiler === id
                ? "border-cerulean-blue-500 bg-cerulean-blue-50 text-cerulean-blue-600"
                : "border-gray-300 text-gray-700 hover:border-cerulean-blue-300 hover:bg-gray-50"
            }`}
          >
            {title}
          </button>
        ))}
      </div>
      {selectedCompiler === "solar" && (
        <p className="mt-2 text-sm text-gray-600">
          <a
            href="https://github.com/paradigmxyz/solar"
            target="_blank"
            rel="noopener noreferrer"
            className="text-cerulean-blue-600 hover:text-cerulean-blue-700 underline"
          >
            Solar
          </a>{" "}
          is a Solidity compiler written in Rust. Select it only if you compiled your contract with Solar, for example
          with <code>forge build --use solar</code>.
        </p>
      )}
    </div>
  );
}
