import { describe, expect, it } from "vitest";
import { retrieveEvidence } from "@/lib/rag";
import { newRecords, type Evidence } from "@/lib/vault-model";
import { parseDataset } from "@/lib/archive-parser";

const base: Evidence = { id: "a", kind: "connections", title: "Asha", content: "Angel investor at Example", person: "Asha", company: "Example", role: "Investor", date: null, topics: [], file: "Connections.csv", url: "" };
const other: Evidence = { ...base, id: "b", title: "Ben", person: "Ben", role: "Designer", content: "Designer at Studio", company: "Studio" };

describe("on-device retrieval", () => {
  it("ranks the matching record and omits unrelated ones", () => {
    expect(retrieveEvidence([other, base], "Who mentions venture capital?").map((r) => r.id)).toEqual(["a"]);
  });
  it("returns nothing rather than unrelated records", () => {
    expect(retrieveEvidence([base], "quantum chemistry")).toEqual([]);
  });
  it("finds a passage deep inside a long record", () => {
    const long = { ...base, content: `${"filler text ".repeat(900)}kubernetes migration` };
    const [hit] = retrieveEvidence([long], "kubernetes", { maxChars: 6000 });
    expect(hit?.content).toContain("kubernetes");
  });
});

describe("import safety", () => {
  it("skips records that are already saved", () => {
    expect(newRecords([base], [{ ...base, id: "copy" }, other]).map((r) => r.id)).toEqual(["b"]);
  });
  it("keeps text split by unquoted commas and reports it", () => {
    const result = parseDataset("Time,Search Query\n2025-01-01,react, node", "SearchQueries.csv");
    expect(result.records[0]?.content).toContain("react, node");
    expect(result.warnings).toHaveLength(1);
  });
  it("treats positions as employment evidence", () => {
    const result = parseDataset("Company Name,Title,Description\nExample,Engineer,Built tools", "Positions.csv");
    expect(result.records[0]?.kind).toBe("employment");
    expect(result.records[0]?.content).toContain("Engineer");
  });
});
