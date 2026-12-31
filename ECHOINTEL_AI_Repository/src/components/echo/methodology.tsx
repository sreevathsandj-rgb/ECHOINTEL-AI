import { BookOpen } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { MODEL } from "@/lib/echo/engine";
import { HONESTY_LINE } from "./bits";

function Block({
  title,
  formula,
  children,
}: {
  title: string;
  formula: string;
  children: ReactNode;
}) {
  return (
    <section className="border-t pt-4">
      <h3 className="font-display text-2xl text-primary">{title}</h3>
      <p className="mt-2 rounded-md bg-secondary px-3 py-2 font-mono text-xs leading-relaxed">
        {formula}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{children}</p>
    </section>
  );
}

export function Methodology({ trigger }: { trigger?: ReactNode }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        {trigger ?? (
          <Button variant="ghost" size="sm">
            <BookOpen />
            <span className="sr-only sm:not-sr-only">Methodology</span>
          </Button>
        )}
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader className="text-left">
          <SheetTitle className="font-display text-3xl font-normal">How scoring works</SheetTitle>
          <SheetDescription>{HONESTY_LINE}</SheetDescription>
        </SheetHeader>
        <div className="mt-5 space-y-5">
          <Block title="AudienceEcho" formula="similarity = (A · B) / (|A| × |B|)">
            Cosine similarity between audience interest profiles. It measures audience fit against
            your segment, and collision between creators. Duplicate reach is assumed to be{" "}
            {MODEL.duplication} × similarity² of a creator’s closest better-funded match.
          </Block>
          <Block
            title="TrendExpiry"
            formula="after peak: R(t) = R_peak × 0.5 ^ ((t − peak) / half-life)"
          >
            Rising trends compound weekly until their peak, then decay. Projected relevance of{" "}
            {MODEL.useNowAt}+ is “Use now”, {MODEL.monitorAt}–{MODEL.useNowAt - 1} “Monitor”, below
            that “Avoid”. It is not live social listening.
          </Block>
          <Block
            title="CreativeDNA"
            formula="fit = 60% × sim(style, campaign) + 40% × sim(style, audience taste)"
          >
            Compares each creator’s content mix with your chosen style and with what the audience
            segment is assumed to prefer.
          </Block>
          <Block
            title="Budget Intelligence"
            formula={`weight = score³ × (1 − up to ${MODEL.overlapPenalty * 100}% overlap trim)`}
          >
            The overlap trim starts at {MODEL.overlapFrom * 100}% similarity. No creator gets more
            than {MODEL.maxShare * 100}% of budget (or one post, if larger) or {MODEL.maxPosts}{" "}
            posts. Anyone whose share is below one post fee is dropped and the money re-split; money
            left over by the caps then books single posts for the next best. Spend rounds down to ₹
            {MODEL.step}.
          </Block>
          <Block
            title="Reach & engagement"
            formula="reach = followers × (1 − (1 − view rate) ^ posts)"
          >
            Engagement = unique reach × engagement rate × (0.7 + 0.6 × creative fit).
          </Block>
          <p className="border-t pt-4 text-sm leading-relaxed text-muted-foreground">
            No model has been trained and no accuracy has been validated. Profiles, trends and fees
            are invented for the demo. The conversions objective only changes score weights; no
            conversions are forecast.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
