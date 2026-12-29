import { expect, it } from "vitest";
import { getVerificationMethods } from "./verificationMethods";

it("offers metadata.json for solc but not for Solar", () => {
  const ids = (compiler: "solc" | "solar") => getVerificationMethods("solidity", compiler).map(({ id }) => id);
  expect(ids("solc")).toEqual(["single-file", "multiple-files", "std-json", "metadata-json"]);
  expect(ids("solar")).toEqual(["single-file", "multiple-files", "std-json"]);
});
