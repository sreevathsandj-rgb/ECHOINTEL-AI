import { TRENDS } from "./data";
import { formatCount } from "./format";
import { INTERESTS, STYLE_DIMENSIONS, type Creator, type Plan } from "./types";

export const CSV_COLUMNS = [
  "name",
  "platform",
  "niche",
  "followers",
  "engagement_rate",
  "rate_inr",
  "view_rate",
  "trend",
  "audience_interests",
  "content_styles",
] as const;

export const MAX_ROWS = 200;

/** RFC 4180 style parsing: quoted fields, escaped quotes, CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"' && source[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && source[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

const escapeCell = (value: string | number) => {
  let text = String(value);
  // Stop spreadsheet apps from running a cell as a formula.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const toCsv = (rows: (string | number)[][]) =>
  rows.map((r) => r.map(escapeCell).join(",")).join("\r\n");

/** "Tech:0.9|Campus:1" → weights in the order of `dimensions`. */
function parseWeights(raw: string, dimensions: readonly string[], column: string) {
  const vector = dimensions.map(() => 0);
  for (const part of raw
    .split(/[|;]/)
    .map((p) => p.trim())
    .filter(Boolean)) {
    const [key = "", value = ""] = part.split(":").map((p) => p.trim());
    const index = dimensions.findIndex((d) => d.toLowerCase() === key.toLowerCase());
    if (index < 0) throw new Error(`${column}: unknown tag "${key}"`);
    const weight = value === "" ? 1 : Number(value);
    if (!Number.isFinite(weight) || weight < 0 || weight > 1) {
      throw new Error(`${column}: "${key}" must be between 0 and 1`);
    }
    vector[index] = weight;
  }
  if (vector.every((v) => v === 0)) throw new Error(`${column}: add at least one tag above 0`);
  return vector;
}

function parseNumber(raw: string, column: string, min: number, max: number) {
  const value = Number(raw.replace(/[,₹%\s]/g, ""));
  if (raw.trim() === "" || !Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${column} must be a number from ${formatCount(min)} to ${formatCount(max)}`);
  }
  return value;
}

export interface ImportResult {
  creators: Creator[];
  errors: string[];
}

export function parseCreatorsCsv(text: string): ImportResult {
  const [header, ...body] = parseCsv(text);
  if (!header) return { creators: [], errors: ["The file is empty."] };

  const names = header.map((h) => h.trim().toLowerCase());
  const missing = CSV_COLUMNS.filter((c) => c !== "view_rate" && !names.includes(c));
  if (missing.length) {
    return { creators: [], errors: [`Missing column(s): ${missing.join(", ")}.`] };
  }
  if (body.length === 0) return { creators: [], errors: ["The file has a header but no rows."] };
  if (body.length > MAX_ROWS) {
    return { creators: [], errors: [`Too many rows: the limit is ${MAX_ROWS}.`] };
  }

  const creators: Creator[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();

  body.forEach((cells, i) => {
    const get = (column: (typeof CSV_COLUMNS)[number]) =>
      (cells[names.indexOf(column)] ?? "").trim();
    try {
      const name = get("name").slice(0, 60);
      if (!name) throw new Error("name is required");
      const platform = (["Instagram", "YouTube"] as const).find(
        (p) => p.toLowerCase() === get("platform").toLowerCase(),
      );
      if (!platform) throw new Error("platform must be Instagram or YouTube");
      const key = `${name.toLowerCase()}|${platform}`;
      if (seen.has(key)) throw new Error(`duplicate of an earlier "${name}" row`);
      const wanted = get("trend").toLowerCase();
      const trend = TRENDS.find((t) => t.id === wanted || t.name.toLowerCase() === wanted);
      if (!trend) throw new Error(`trend must be one of: ${TRENDS.map((t) => t.id).join(", ")}`);
      const creator: Creator = {
        id: `csv-${i + 1}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        name,
        platform,
        niche: get("niche").slice(0, 40) || "General",
        followers: parseNumber(get("followers"), "followers", 100, 500_000_000),
        engagementRate: parseNumber(get("engagement_rate"), "engagement_rate", 0, 100),
        ratePerPost: parseNumber(get("rate_inr"), "rate_inr", 500, 100_000_000),
        viewRate: get("view_rate") ? parseNumber(get("view_rate"), "view_rate", 0.01, 1) : 0.3,
        trendId: trend.id,
        audience: parseWeights(get("audience_interests"), INTERESTS, "audience_interests"),
        style: parseWeights(get("content_styles"), STYLE_DIMENSIONS, "content_styles"),
        source: "imported",
      };
      seen.add(key);
      creators.push(creator);
    } catch (error) {
      errors.push(`Row ${i + 2}: ${error instanceof Error ? error.message : "invalid row"}.`);
    }
  });

  return { creators, errors };
}

export const csvTemplate = () =>
  toCsv([
    [...CSV_COLUMNS],
    [
      "Sample Creator One",
      "Instagram",
      "Campus life",
      120000,
      7.2,
      30000,
      0.4,
      "campuslife",
      "Campus:1|Comedy:0.6|Tech:0.4",
      "Lifestyle:1|Humour:0.5",
    ],
    [
      "Sample Creator Two",
      "YouTube",
      "Tech reviews",
      350000,
      5.1,
      80000,
      0.32,
      "faceoff",
      "Tech:1|Gaming:0.5|Finance:0.3",
      "Review:1|Unboxing:0.7",
    ],
  ]);

export function planToCsv(plan: Plan): string {
  const trendName = new Map(plan.trends.map((t) => [t.trend.id, t.trend.name]));
  return toCsv([
    [
      "rank",
      "creator",
      "platform",
      "niche",
      "data_source",
      "selected",
      "relevance",
      "audience_fit",
      "trend_at_launch",
      "creative_fit",
      "trend",
      "suggested_spend_inr",
      "est_reach",
      "est_incremental_reach",
      "est_engagements",
      "reason",
      "estimate_basis",
    ],
    ...plan.rows.map((r) => [
      r.rank,
      r.creator.name,
      r.creator.platform,
      r.creator.niche,
      r.creator.source,
      r.included ? "yes" : "no",
      Math.round(r.relevance),
      Math.round(r.audienceFit),
      Math.round(r.trendScore),
      Math.round(r.creativeFit),
      trendName.get(r.creator.trendId) ?? r.creator.trendId,
      r.spend,
      Math.round(r.reach),
      Math.round(r.incrementalReach),
      Math.round(r.engagements),
      r.reason,
      "Modelled demo estimate, heuristic scoring",
    ]),
  ]);
}

export function downloadCsv(filename: string, csv: string) {
  // The BOM makes Excel read ₹ and curly quotes correctly.
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
