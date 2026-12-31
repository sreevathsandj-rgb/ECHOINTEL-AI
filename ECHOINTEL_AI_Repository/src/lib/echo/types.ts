// Shared shapes for the ECHOINTEL engines. A real data integration only needs to
// produce `Creator[]` and `Trend[]`; the engines and UI read nothing else.

export const INTERESTS = [
  "Tech",
  "Gaming",
  "Fashion",
  "Music",
  "Fitness",
  "Food",
  "Finance",
  "Campus",
  "Travel",
  "Comedy",
] as const;

export const STYLE_DIMENSIONS = [
  "Cinematic",
  "Humour",
  "Review",
  "Lifestyle",
  "Unboxing",
  "Challenge",
] as const;

export type Platform = "Instagram" | "YouTube";

export type SegmentId = "college" | "professionals" | "gamers" | "style" | "tech";

export type StyleId = "review" | "unboxing" | "humour" | "lifestyle" | "cinematic" | "challenge";

export type ObjectiveId = "reach_engagement" | "awareness" | "engagement" | "conversions";

export interface Creator {
  id: string;
  name: string;
  platform: Platform;
  niche: string;
  followers: number;
  /** Percentage, e.g. 6.2 means 6.2%. */
  engagementRate: number;
  /** Indicative fee for one deliverable, in INR. */
  ratePerPost: number;
  /** Share of followers reached by one post, 0–1. */
  viewRate: number;
  trendId: string;
  /** Audience interest weights, same order as INTERESTS, each 0–1. */
  audience: number[];
  /** Content style weights, same order as STYLE_DIMENSIONS, each 0–1. */
  style: number[];
  source: "synthetic" | "imported";
}

export interface Trend {
  id: string;
  name: string;
  /** Relevance today, 0–100. */
  current: number;
  /** Weekly growth while the trend is still rising. */
  momentum: number;
  /** Days from today until the peak; 0 when the peak has passed. */
  peakInDays: number;
  /** Days for relevance to halve after the peak. */
  halfLifeDays: number;
}

export interface Segment {
  id: SegmentId;
  label: string;
  interests: number[];
  stylePreference: number[];
}

export interface CampaignSettings {
  name: string;
  segment: SegmentId;
  budget: number;
  horizon: number;
  objective: ObjectiveId;
  style: StyleId;
  threshold: number;
}

export interface Weights {
  audience: number;
  trend: number;
  creative: number;
  engagement: number;
  reach: number;
}

export type TrendStatus = "use" | "monitor" | "avoid";

export interface TrendForecast {
  trend: Trend;
  atLaunch: number;
  status: TrendStatus;
  direction: "rising" | "steady" | "fading";
}

export interface OverlapLink {
  id: string;
  name: string;
  similarity: number;
}

export interface CreatorResult {
  creator: Creator;
  rank: number;
  audienceFit: number;
  trendScore: number;
  creativeFit: number;
  engagementScore: number;
  efficiencyScore: number;
  relevance: number;
  meetsThreshold: boolean;
  included: boolean;
  forced: boolean;
  /** Closest audience among higher-ranked included creators. */
  overlapPeak: OverlapLink | null;
  overlapFactor: number;
  spend: number;
  posts: number;
  reach: number;
  /** Reach left after removing the modelled duplicate share. */
  incrementalReach: number;
  engagements: number;
  reason: string;
}

export interface Plan {
  rows: CreatorResult[];
  funded: CreatorResult[];
  trends: TrendForecast[];
  weights: Weights;
  plannedSpend: number;
  remaining: number;
  grossReach: number;
  uniqueReach: number;
  engagements: number;
  /** Spend-weighted mean audience similarity between funded creators, 0–1. */
  overlapRisk: number | null;
  freshness: number | null;
  cheapestRate: number | null;
}
