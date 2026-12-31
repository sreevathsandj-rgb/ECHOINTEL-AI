import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { OBJECTIVES, STYLES } from "@/lib/echo/data";
import { cosineSimilarity } from "@/lib/echo/engine";
import { pct } from "@/lib/echo/format";
import { SectionHeading } from "./bits";
import { useCampaign } from "./campaign-store";

export function ExplainPanel() {
  const { plan, settings } = useCampaign();
  const { funded, weights, trends } = plan;

  let pair: { a: string; b: string; similarity: number } | null = null;
  funded.forEach((a, i) => {
    for (const b of funded.slice(i + 1)) {
      const similarity = cosineSimilarity(a.creator.audience, b.creator.audience);
      if (!pair || similarity > pair.similarity) {
        pair = { a: a.creator.name, b: b.creator.name, similarity };
      }
    }
  });
  const collision = pair as { a: string; b: string; similarity: number } | null;

  // The hottest trend today that will not survive to launch.
  const trap = [...trends]
    .filter((t) => t.status === "avoid")
    .sort((a, b) => b.trend.current - a.trend.current)[0];
  const bestTrend = [...trends].sort((a, b) => b.atLaunch - a.atLaunch)[0];
  const bestStyle = [...funded].sort((a, b) => b.creativeFit - a.creativeFit)[0];

  const engines = [
    {
      to: "/audience-echo" as const,
      name: "AudienceEcho",
      question: "Who do they really reach?",
      finding: collision
        ? `Closest funded audiences: ${collision.a} and ${collision.b}, ${pct(collision.similarity)} similar. The lower-ranked one is trimmed.`
        : "Fund two or more creators to compare audiences.",
      share: weights.audience,
    },
    {
      to: "/trend-expiry" as const,
      name: "TrendExpiry",
      question: "Will the trend survive to launch?",
      finding: trap
        ? `“${trap.trend.name}” is ${Math.round(trap.trend.current)} today but ${Math.round(trap.atLaunch)} on day ${settings.horizon}. Avoid it.`
        : bestTrend
          ? `“${bestTrend.trend.name}” leads on day ${settings.horizon} at ${Math.round(bestTrend.atLaunch)}/100.`
          : "No trends loaded.",
      share: weights.trend,
    },
    {
      to: "/creative-dna" as const,
      name: "CreativeDNA",
      question: "Does their content fit the idea?",
      finding: bestStyle
        ? `${bestStyle.creator.name} fits “${STYLES[settings.style].label}” best among funded creators at ${Math.round(bestStyle.creativeFit)}/100.`
        : "Fund at least one creator to compare styles.",
      share: weights.creative,
    },
  ];

  return (
    <section className="space-y-4">
      <SectionHeading eyebrow="Explainability" title="Why this plan">
        Three engines score each creator; the budget then follows the score, trimmed where audiences
        collide.
      </SectionHeading>
      <ul className="grid gap-3 md:grid-cols-3">
        {engines.map((engine) => (
          <li key={engine.name} className="panel flex flex-col p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-2xl text-primary">{engine.name}</h3>
              <span className="text-xs font-bold tabular-nums">{pct(engine.share)} of score</span>
            </div>
            <p className="eyebrow mt-1">{engine.question}</p>
            <p className="mt-3 flex-1 text-sm leading-relaxed">{engine.finding}</p>
            <Link
              to={engine.to}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              Open {engine.name}
              <ArrowRight className="size-4" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="panel flex flex-col gap-2 p-4 text-sm sm:px-5">
        <p>
          <span className="eyebrow mr-2">Score ({OBJECTIVES[settings.objective].label})</span>
          {pct(weights.audience)} audience + {pct(weights.trend)} trend + {pct(weights.creative)}{" "}
          creative + {pct(weights.engagement)} engagement + {pct(weights.reach)} reach value
        </p>
        <p>
          <span className="eyebrow mr-2">Budget</span>
          Share ∝ score³ × overlap trim, capped per creator, never above your budget.
        </p>
      </div>
    </section>
  );
}
