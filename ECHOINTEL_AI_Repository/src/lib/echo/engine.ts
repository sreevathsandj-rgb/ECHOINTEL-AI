// Pure, deterministic heuristics. No network, no trained model: every number the
// UI shows is derived here from the campaign settings plus the dataset passed in.
import { OBJECTIVES, SEGMENTS, STYLES } from "./data";
import type {
  CampaignSettings,
  Creator,
  CreatorResult,
  OverlapLink,
  Plan,
  Trend,
  TrendForecast,
  TrendStatus,
  Weights,
} from "./types";

export const MODEL = {
  /** Most deliverables one creator can be booked for. */
  maxPosts: 4,
  /** Most of the budget one creator can take (never below one deliverable). */
  maxShare: 0.3,
  /** Spend is rounded down to this step, in INR. */
  step: 500,
  /** Similarity where the budget penalty starts. */
  overlapFrom: 0.6,
  /** Largest share of a creator's weight the overlap penalty removes. */
  overlapPenalty: 0.6,
  /** Duplicated reach share = this × similarity². */
  duplication: 0.5,
  useNowAt: 65,
  monitorAt: 45,
} as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    dot += x * y;
    na += x * x;
    nb += y * y;
  }
  return na === 0 || nb === 0 ? 0 : clamp(dot / Math.sqrt(na * nb), 0, 1);
}

/** Relevance `day` days from now: compounding rise until the peak, half-life decay after it. */
export function trendRelevance(trend: Trend, day: number): number {
  const rise = (d: number) => Math.min(100, trend.current * Math.pow(1 + trend.momentum, d / 7));
  if (day <= trend.peakInDays) return rise(day);
  return rise(trend.peakInDays) * Math.pow(0.5, (day - trend.peakInDays) / trend.halfLifeDays);
}

export function trendStatus(atLaunch: number): TrendStatus {
  if (atLaunch >= MODEL.useNowAt) return "use";
  return atLaunch >= MODEL.monitorAt ? "monitor" : "avoid";
}

export function forecastTrend(trend: Trend, horizon: number): TrendForecast {
  const atLaunch = trendRelevance(trend, horizon);
  const change = atLaunch - trend.current;
  return {
    trend,
    atLaunch,
    status: trendStatus(atLaunch),
    direction: change > 3 ? "rising" : change < -8 ? "fading" : "steady",
  };
}

/** 60% match with the campaign's style, 40% match with what the audience likes. */
export function creativeFit(creatorStyle: number[], campaignStyle: number[], preference: number[]) {
  return (
    100 *
    (0.6 * cosineSimilarity(creatorStyle, campaignStyle) +
      0.4 * cosineSimilarity(creatorStyle, preference))
  );
}

/** Frequency saturation: each extra post reaches a share of those not yet reached. */
export function estimateReach(creator: Creator, spend: number): number {
  if (spend <= 0) return 0;
  return creator.followers * (1 - Math.pow(1 - creator.viewRate, spend / creator.ratePerPost));
}

interface Candidate {
  id: string;
  weight: number;
  rate: number;
}

/**
 * Splits the budget in proportion to weight, capping each creator and dropping the
 * weakest until everyone funded can afford at least one deliverable.
 */
export function allocateBudget(candidates: Candidate[], budget: number): Map<string, number> {
  // Anyone costing more than the whole budget can never be booked.
  const pool = candidates
    .filter((c) => c.weight > 0 && c.rate > 0 && c.rate <= budget)
    .sort((a, b) => b.weight - a.weight);
  const dropped: Candidate[] = [];

  while (pool.length > 0) {
    const shares = new Map<string, number>();
    let left = Math.max(0, budget);
    let open = [...pool];
    // Water-filling: fix anyone over their cap, then re-split what is left.
    for (;;) {
      const total = open.reduce((s, c) => s + c.weight, 0);
      const capOf = (c: Candidate) =>
        Math.min(MODEL.maxPosts * c.rate, Math.max(MODEL.maxShare * budget, c.rate));
      const over = open.filter((c) => (left * c.weight) / total > capOf(c));
      if (over.length === 0) {
        for (const c of open) shares.set(c.id, (left * c.weight) / total);
        break;
      }
      for (const c of over) {
        const given = Math.min(capOf(c), left);
        shares.set(c.id, given);
        left -= given;
      }
      open = open.filter((c) => !over.includes(c));
      if (open.length === 0) break;
    }

    const short = pool.filter((c) => (shares.get(c.id) ?? 0) < c.rate - 0.001);
    const weakest = short[short.length - 1];
    if (!weakest) {
      // Money stranded by the caps books one post for the next-best dropped creators.
      let spare = budget - [...shares.values()].reduce((s, v) => s + v, 0);
      for (const c of dropped.sort((a, b) => b.weight - a.weight)) {
        if (c.rate > spare + 0.001) continue;
        shares.set(c.id, c.rate);
        spare -= c.rate;
      }
      for (const [id, amount] of shares) {
        shares.set(id, Math.floor((amount + 0.001) / MODEL.step) * MODEL.step);
      }
      return shares;
    }
    dropped.push(...pool.splice(pool.indexOf(weakest), 1));
  }
  return new Map();
}

function scoreCreator(
  creator: Creator,
  settings: CampaignSettings,
  trends: Map<string, Trend>,
  weights: Weights,
  bestEfficiency: number,
) {
  const segment = SEGMENTS[settings.segment];
  const trend = trends.get(creator.trendId);
  const audienceFit = 100 * cosineSimilarity(creator.audience, segment.interests);
  const trendScore = trend ? trendRelevance(trend, settings.horizon) : 0;
  const creative = creativeFit(
    creator.style,
    STYLES[settings.style].vector,
    segment.stylePreference,
  );
  const engagementScore = clamp((creator.engagementRate / 10) * 100, 0, 100);
  // Square root softens the gap between very cheap and very expensive reach.
  const efficiency = (creator.followers * creator.viewRate) / creator.ratePerPost;
  const efficiencyScore = bestEfficiency > 0 ? 100 * Math.sqrt(efficiency / bestEfficiency) : 0;
  const relevance =
    weights.audience * audienceFit +
    weights.trend * trendScore +
    weights.creative * creative +
    weights.engagement * engagementScore +
    weights.reach * efficiencyScore;
  return {
    creator,
    audienceFit,
    trendScore,
    creativeFit: creative,
    engagementScore,
    efficiencyScore,
    relevance,
  };
}

function explain(row: CreatorResult, settings: CampaignSettings, trend: Trend | undefined): string {
  const segment = SEGMENTS[settings.segment].label.replace(/ \(.*\)/, "").toLowerCase();
  const signals = [
    {
      score: row.audienceFit,
      text: `${Math.round(row.audienceFit)}% audience match with ${segment}`,
    },
    {
      score: row.trendScore,
      text: `“${trend?.name ?? "trend"}” holds ${Math.round(row.trendScore)}/100 at launch`,
    },
    { score: row.creativeFit, text: `${Math.round(row.creativeFit)}% creative style fit` },
    {
      score: row.engagementScore,
      text: `strong ${row.creator.engagementRate.toFixed(1)}% engagement`,
    },
  ].sort((a, b) => b.score - a.score);
  const lead = `${signals[0]?.text ?? ""}; ${signals[1]?.text ?? ""}.`;
  const sentence = lead.charAt(0).toUpperCase() + lead.slice(1);

  if (!row.meetsThreshold && !row.forced) {
    return `Relevance ${Math.round(row.relevance)} is below your ${settings.threshold} threshold. ${sentence}`;
  }
  if (!row.included) return `Excluded by you. ${sentence}`;
  if (row.spend === 0) {
    if (row.creator.ratePerPost > settings.budget) {
      return `Not funded: one post costs more than the whole budget. ${sentence}`;
    }
    if (row.overlapFactor < 0.8 && row.overlapPeak) {
      return `Not funded: ${Math.round(row.overlapPeak.similarity * 100)}% audience collision with ${row.overlapPeak.name} cut its share below one post fee. ${sentence}`;
    }
    return `Not funded: its share of the budget is below one post fee. ${sentence}`;
  }
  if (row.overlapFactor < 0.9 && row.overlapPeak) {
    return `${sentence} Spend trimmed for ${Math.round(row.overlapPeak.similarity * 100)}% audience overlap with ${row.overlapPeak.name}.`;
  }
  if (trend && trendStatus(row.trendScore) === "avoid") {
    return `${sentence} Caution: the linked trend will have faded by launch.`;
  }
  return sentence;
}

/** `overrides[id]` forces a creator in (true) or out (false), ignoring the threshold. */
export function buildPlan(
  settings: CampaignSettings,
  creators: Creator[],
  trendList: Trend[],
  overrides: Record<string, boolean> = {},
): Plan {
  const weights = OBJECTIVES[settings.objective].weights;
  const trends = new Map(trendList.map((t) => [t.id, t]));
  const bestEfficiency = Math.max(
    0,
    ...creators.map((c) => (c.followers * c.viewRate) / c.ratePerPost),
  );

  const scored = creators
    .map((c) => scoreCreator(c, settings, trends, weights, bestEfficiency))
    .sort((a, b) => b.relevance - a.relevance);

  const rows: CreatorResult[] = scored.map((s, index) => {
    const override = overrides[s.creator.id];
    // Compare on the rounded score so the number on screen matches the rule.
    const meetsThreshold = Math.round(s.relevance) >= settings.threshold;
    return {
      ...s,
      rank: index + 1,
      meetsThreshold,
      included: override ?? meetsThreshold,
      forced: override === true && !meetsThreshold,
      overlapPeak: null,
      overlapFactor: 1,
      spend: 0,
      posts: 0,
      reach: 0,
      incrementalReach: 0,
      engagements: 0,
      reason: "",
    };
  });

  // Overlap only counts against higher-ranked creators who actually get money. Funding
  // depends on the trim and the trim on funding, so repeat until the funded set settles.
  const included = rows.filter((r) => r.included);
  let anchors = new Set(included.map((r) => r.creator.id));
  let spend = new Map<string, number>();
  for (let pass = 0; pass < 6; pass++) {
    const above: Creator[] = [];
    for (const row of included) {
      let peak: OverlapLink | null = null;
      for (const other of above) {
        const similarity = cosineSimilarity(row.creator.audience, other.audience);
        if (!peak || similarity > peak.similarity) {
          peak = { id: other.id, name: other.name, similarity };
        }
      }
      const excess = clamp(
        ((peak?.similarity ?? 0) - MODEL.overlapFrom) / (1 - MODEL.overlapFrom),
        0,
        1,
      );
      row.overlapPeak = peak;
      row.overlapFactor = 1 - MODEL.overlapPenalty * excess;
      if (anchors.has(row.creator.id)) above.push(row.creator);
    }

    spend = allocateBudget(
      included.map((r) => ({
        id: r.creator.id,
        weight: Math.pow(r.relevance / 100, 3) * r.overlapFactor,
        rate: r.creator.ratePerPost,
      })),
      settings.budget,
    );
    const funded = [...spend].filter(([, amount]) => amount > 0).map(([id]) => id);
    const settled = funded.length === anchors.size && funded.every((id) => anchors.has(id));
    anchors = new Set(funded);
    if (settled) break;
  }

  for (const row of rows) {
    row.spend = spend.get(row.creator.id) ?? 0;
    row.posts = row.spend / row.creator.ratePerPost;
    row.reach = estimateReach(row.creator, row.spend);
  }

  const funded = rows.filter((r) => r.spend > 0).sort((a, b) => b.spend - a.spend);
  funded.forEach((row, i) => {
    const closest = Math.max(
      0,
      ...funded.slice(0, i).map((o) => cosineSimilarity(row.creator.audience, o.creator.audience)),
    );
    row.incrementalReach = row.reach * (1 - MODEL.duplication * closest * closest);
    // Engagement is counted on de-duplicated reach, the more conservative base.
    row.engagements =
      row.incrementalReach *
      (row.creator.engagementRate / 100) *
      (0.7 + (0.6 * row.creativeFit) / 100);
  });

  for (const row of rows) row.reason = explain(row, settings, trends.get(row.creator.trendId));

  let pairWeight = 0;
  let pairSum = 0;
  funded.forEach((a, i) => {
    for (const b of funded.slice(i + 1)) {
      const w = a.spend * b.spend;
      pairWeight += w;
      pairSum += w * cosineSimilarity(a.creator.audience, b.creator.audience);
    }
  });

  const sum = (pick: (r: CreatorResult) => number) => funded.reduce((s, r) => s + pick(r), 0);
  const plannedSpend = sum((r) => r.spend);

  return {
    rows,
    funded,
    weights,
    trends: trendList.map((t) => forecastTrend(t, settings.horizon)),
    plannedSpend,
    remaining: Math.max(0, settings.budget - plannedSpend),
    grossReach: sum((r) => r.reach),
    uniqueReach: sum((r) => r.incrementalReach),
    engagements: sum((r) => r.engagements),
    overlapRisk: funded.length === 0 ? null : pairWeight > 0 ? pairSum / pairWeight : 0,
    freshness: plannedSpend > 0 ? sum((r) => r.trendScore * r.spend) / plannedSpend : null,
    cheapestRate: creators.length ? Math.min(...creators.map((c) => c.ratePerPost)) : null,
  };
}

export function overlapLevel(similarity: number): "Low" | "Moderate" | "High" {
  if (similarity >= 0.75) return "High";
  return similarity >= 0.55 ? "Moderate" : "Low";
}
