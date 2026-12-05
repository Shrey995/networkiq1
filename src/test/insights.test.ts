import { describe, expect, it } from "vitest";
import { monthlyActivity, quietContacts, summarizePeople, topValues } from "@/lib/insights";
import type { Evidence } from "@/lib/vault-model";

const person: Evidence = { id: "p", kind: "connections", title: "Asha Rao", person: "Asha Rao", company: "Example", role: "Engineer", content: "x", date: "2023-01-10T00:00:00.000Z", topics: [], file: "Connections.csv", url: "" };
const message: Evidence = { ...person, id: "m", kind: "messages", person: "asha  rao", date: "2024-02-15T00:00:00.000Z" };

describe("workspace insights", () => {
  it("matches interactions to connections by name", () => {
    const [p] = summarizePeople([person, message]);
    expect(p?.interactions).toBe(1);
    expect(p?.lastContact).toBe(message.date);
  });
  it("lists quiet contacts only when an interaction is old", () => {
    const people = summarizePeople([person, message]);
    expect(quietContacts(people, Date.parse("2025-01-01"))).toHaveLength(1);
    expect(quietContacts(people, Date.parse("2024-03-01"))).toHaveLength(0);
    expect(quietContacts(summarizePeople([person]), Date.parse("2025-01-01"))).toHaveLength(0);
  });
  it("counts twelve months ending at the newest record", () => {
    const months = monthlyActivity([person, message]);
    expect(months).toHaveLength(12);
    expect(months.at(-1)).toEqual({ month: "2024-02", count: 1 });
  });
  it("counts companies from connections only", () => {
    expect(topValues([person, message], "company")).toEqual([{ label: "Example", count: 1 }]);
  });
});
