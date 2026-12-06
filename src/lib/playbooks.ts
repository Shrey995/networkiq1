/**
 * Focus profiles: who is using NetworkIQ and what they usually look for.
 * Everything here is plain keyword matching over the user's own archive.
 * No scoring of intent, availability or suitability, and no protected traits.
 */

export type FocusId = "founder" | "recruiter" | "marketer" | "researcher" | "jobseeker";

export type Focus = {
  id: FocusId;
  label: string;
  /** Short line shown on the picker. */
  blurb: string;
  headline: string;
  promise: string;
  questions: string[];
  lenses: { label: string; query: string }[];
  /** Where this focus usually starts. */
  tool: { to: "/leads" | "/hires" | "/people" | "/resume"; label: string };
};

export const FOCUSES: Focus[] = [
  {
    id: "founder",
    label: "Founder or investor",
    blurb: "Find intros, advisors and investors you already know.",
    headline: "Who in your network can open the next door?",
    promise: "Search years of connections and conversations for investors, advisors and operators.",
    questions: [
      "Which connections mention angel investing or venture capital?",
      "Who have I talked to about fundraising?",
      "Which connections work in AI or machine learning?",
    ],
    lenses: [
      { label: "Investors", query: "investor venture capital angel partner" },
      { label: "Founders", query: "founder cofounder CEO startup" },
      { label: "Advisors", query: "advisor mentor board" },
      { label: "Hiring leaders", query: "head of VP director engineering" },
    ],
    tool: { to: "/leads", label: "Research companies" },
  },
  {
    id: "recruiter",
    label: "Recruiter or talent partner",
    blurb: "Search past candidates and conversations for the next role.",
    headline: "Who have you already talked to for this role?",
    promise: "Search your own connections and past conversations by role, skill and seniority.",
    questions: [
      "Which connections work as software engineers?",
      "Find conversations about open roles or hiring",
      "Who has experience in data or machine learning?",
    ],
    lenses: [
      { label: "Engineers", query: "engineer developer software" },
      { label: "Product and design", query: "product manager designer UX" },
      { label: "Data and AI", query: "data scientist machine learning AI" },
      { label: "Sales and marketing", query: "sales marketing growth revenue" },
    ],
    tool: { to: "/hires", label: "Open talent search" },
  },
  {
    id: "marketer",
    label: "Marketer or partnerships",
    blurb: "Find customers, partners, speakers and collaborators you already know.",
    headline: "Which of your contacts fit this campaign?",
    promise: "Turn your existing relationships into partner, speaker and customer research.",
    questions: [
      "Which connections work in marketing or growth?",
      "Who have I talked to about events or podcasts?",
      "Find connections at agencies or partner companies",
    ],
    lenses: [
      { label: "Marketing leaders", query: "marketing growth brand CMO" },
      { label: "Founders and owners", query: "founder CEO owner" },
      { label: "Events and media", query: "podcast speaker events host media" },
      { label: "Partnerships", query: "partnerships alliances business development" },
    ],
    tool: { to: "/leads", label: "Research companies" },
  },
  {
    id: "researcher",
    label: "Lead researcher",
    blurb: "Map who you know at the accounts you are researching.",
    headline: "Who do you already know at this account?",
    promise: "Look up a company and see every person and conversation in your own archive.",
    questions: [
      "Who do I know at a company I am researching?",
      "Which directors or VPs are in my connections?",
      "Find conversations that mention a product or tool",
    ],
    lenses: [
      { label: "Executives", query: "CEO CTO CFO COO chief founder" },
      { label: "VPs and heads", query: "VP vice president head of" },
      { label: "Directors", query: "director" },
      { label: "Operations", query: "operations procurement finance" },
    ],
    tool: { to: "/leads", label: "Research companies" },
  },
  {
    id: "jobseeker",
    label: "Job seeker or career switcher",
    blurb: "Find warm paths into companies and reuse your career history.",
    headline: "What is your warmest way into a company?",
    promise: "See who you know at target companies, and turn old resumes into a fresh draft.",
    questions: [
      "Who do I know at companies I want to join?",
      "Which connections are recruiters or hiring managers?",
      "Show evidence of my recurring professional topics",
    ],
    lenses: [
      { label: "Recruiters", query: "recruiter talent acquisition" },
      { label: "Hiring managers", query: "engineering manager hiring head of director" },
      { label: "Former colleagues", query: "colleague team" },
      { label: "Mentors", query: "mentor advisor coach" },
    ],
    tool: { to: "/resume", label: "Build a resume draft" },
  },
];

export function focusById(id: string | null | undefined): Focus | null {
  return FOCUSES.find((f) => f.id === id) ?? null;
}

export const SENIORITY = ["Executive", "VP or head", "Director", "Manager or lead", "Individual contributor", "Not recorded"] as const;
export type Seniority = (typeof SENIORITY)[number];

const RULES: [RegExp, Seniority][] = [
  [/\b(founder|co-?founder|ceo|cto|cfo|coo|cmo|cio|chief|owner|president|managing director|general partner)\b/i, "Executive"],
  [/\b(svp|evp|vp|vice president|head of)\b/i, "VP or head"],
  [/\bdirector\b/i, "Director"],
  [/\b(manager|lead|supervisor)\b/i, "Manager or lead"],
];

/** Keyword rule over a job title. A title match, not a judgement about the person. */
export function seniorityOf(role: string): Seniority {
  const title = role.trim();
  if (!title) return "Not recorded";
  return RULES.find(([rule]) => rule.test(title))?.[1] ?? "Individual contributor";
}
