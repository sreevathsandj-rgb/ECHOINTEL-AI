import { describe, expect, it } from "vitest";

import { csvTemplate, parseCreatorsCsv, toCsv } from "@/lib/echo/csv";
import { DEMO_SETTINGS, SEED_CREATORS, TRENDS } from "@/lib/echo/data";
import { buildPlan, cosineSimilarity, creativeFit, trendRelevance } from "@/lib/echo/engine";

const plan = (patch = {}, overrides = {}) =>
  buildPlan({ ...DEMO_SETTINGS, ...patch }, SEED_CREATORS, TRENDS, overrides);

describe("ECHOINTEL engines", () => {
  it("never spends more than the budget", () => {
    for (const budget of [0, 10_000, 25_000, 99_999, 200_000, 1_000_000, 2_500_000, 90_000_000]) {
      const result = plan({ budget });
      expect(result.plannedSpend).toBeLessThanOrEqual(budget);
      expect(result.remaining).toBe(budget - result.plannedSpend);
    }
  });

  it("funds an affordable creator even when the strongest ones cost more than the budget", () => {
    expect(plan({ budget: 30_000, threshold: 0 }).funded.length).toBeGreaterThan(0);
  });

  it("scores audience overlap with cosine similarity", () => {
    expect(cosineSimilarity([1, 2, 3], [2, 4, 6])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBe(0);
    expect(cosineSimilarity([0, 0], [1, 1])).toBe(0);
  });

  it("halves a trend's relevance one half-life after its peak", () => {
    const trend = { id: "t", name: "T", current: 80, momentum: 0, peakInDays: 0, halfLifeDays: 7 };
    expect(trendRelevance(trend, 7)).toBeCloseTo(40);
    expect(trendRelevance(trend, 14)).toBeCloseTo(20);
  });

  it("gives a perfect creative fit when content, campaign and audience taste align", () => {
    expect(creativeFit([1, 0.5], [1, 0.5], [1, 0.5])).toBeCloseTo(100);
  });

  it("leaves out creators below the relevance threshold", () => {
    const result = plan({ threshold: 75 });
    for (const row of result.funded) expect(Math.round(row.relevance)).toBeGreaterThanOrEqual(75);
  });

  it("gives an excluded creator nothing and re-splits the budget", () => {
    const first = plan().funded[0];
    expect(first).toBeDefined();
    const id = first?.creator.id ?? "";
    const result = plan({}, { [id]: false });
    expect(result.rows.find((r) => r.creator.id === id)?.spend).toBe(0);
    expect(result.plannedSpend).toBeGreaterThan(0);
  });

  it("imports its own CSV template and rejects bad rows with a reason", () => {
    expect(parseCreatorsCsv(csvTemplate())).toMatchObject({ errors: [] });
    const bad = `${csvTemplate()}\r\nBroken,TikTok,x,abc,5,1000,0.3,campuslife,Tech:1,Review:1`;
    const result = parseCreatorsCsv(bad);
    expect(result.creators).toHaveLength(2);
    expect(result.errors[0]).toContain("Row 4");
    expect(parseCreatorsCsv("name,platform\r\na,b").creators).toHaveLength(0);
  });

  it("stops exported text from running as a spreadsheet formula", () => {
    expect(toCsv([["=HYPERLINK(1)", -5]])).toBe("'=HYPERLINK(1),-5");
  });
});
