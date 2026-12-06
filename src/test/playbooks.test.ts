import { describe, expect, it } from "vitest";
import { FOCUSES, focusById, seniorityOf } from "@/lib/playbooks";
import { companyCounts, coworkers, PERSON_SORTS, summarizePeople } from "@/lib/insights";
import { prohibitedRequests, requireSafeRequest } from "@/lib/usage-policy";
import type { Evidence } from "@/lib/vault-model";

const person = (id: string, name: string, company: string, role: string, date: string | null = null): Evidence => ({
  id, kind: "connections", title: name, person: name, company, role, content: `${role} at ${company}`, date, topics: [], file: "Connections.csv", url: "",
});
const msg = (name: string, date: string): Evidence => ({ ...person("m" + name + date, name, "", ""), kind: "messages", date });

describe("focus profiles", () => {
  it("has unique ids and resolves them", () => {
    expect(new Set(FOCUSES.map((f) => f.id)).size).toBe(FOCUSES.length);
    expect(focusById("recruiter")?.label).toMatch(/Recruiter/);
    expect(focusById("nope")).toBeNull();
    expect(focusById(null)).toBeNull();
  });
  it("gives every focus questions, lenses and a starting tool", () => {
    for (const f of FOCUSES) {
      expect(f.questions.length).toBeGreaterThan(1);
      expect(f.lenses.length).toBeGreaterThan(1);
      expect(f.tool.label.length).toBeGreaterThan(0);
    }
  });
  it("keeps every shortcut inside the safe-use rules", () => {
    for (const f of FOCUSES) {
      for (const text of [...f.questions, ...f.lenses.map((l) => l.query)]) {
        expect(() => requireSafeRequest(text)).not.toThrow();
      }
    }
    expect(prohibitedRequests.length).toBeGreaterThan(0);
  });
});

describe("seniority from titles", () => {
  it.each([
    ["Co-Founder & CEO", "Executive"],
    ["Chief Technology Officer", "Executive"],
    ["VP of Engineering", "VP or head"],
    ["Head of Growth", "VP or head"],
    ["Director, Product", "Director"],
    ["Engineering Manager", "Manager or lead"],
    ["Software Engineer", "Individual contributor"],
    ["", "Not recorded"],
  ])("%s -> %s", (role, expected) => {
    expect(seniorityOf(role)).toBe(expected);
  });
});

describe("people and companies", () => {
  const records = [
    person("a", "Asha Rao", "Northwind", "VP of Sales", "2023-01-01"),
    person("b", "Ben Carter", "northwind", "Engineer", "2024-01-01"),
    person("c", "Chen Wei", "Contoso", "Director of Data"),
    msg("Asha Rao", "2025-03-01"),
    msg("Asha Rao", "2025-04-01"),
  ];
  const people = summarizePeople(records);

  it("adds seniority and counts interactions", () => {
    const asha = people.find((p) => p.id === "a");
    expect(asha?.seniority).toBe("VP or head");
    expect(asha?.interactions).toBe(2);
    expect(asha?.lastContact).toBe("2025-04-01");
  });
  it("counts companies and ranks by size", () => {
    expect(companyCounts(people)[0]).toEqual({ company: "Northwind", count: 2, interacted: 1 });
    expect(companyCounts(people, 1)).toHaveLength(1);
  });
  it("finds coworkers at the same company, ignoring case, most recent contact first", () => {
    const north = people.filter((p) => p.company.toLowerCase() === "northwind");
    expect(north).toHaveLength(2);
    expect(coworkers(people, { id: "b", company: "northwind" }).map((p) => p.id)).toEqual(["a"]);
    expect(coworkers(people, { id: "c", company: "" })).toEqual([]);
  });
  it("sorts by recent contact, with people never contacted last", () => {
    const sorted = [...people].sort(PERSON_SORTS.recent.compare);
    expect(sorted[0]?.id).toBe("a");
  });
});
