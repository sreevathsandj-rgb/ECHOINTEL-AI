import { SlidersHorizontal } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { OBJECTIVES, SEGMENTS, STYLES } from "@/lib/echo/data";
import { formatINRShort } from "@/lib/echo/format";
import type { ObjectiveId, SegmentId, StyleId } from "@/lib/echo/types";
import { cn } from "@/lib/utils";
import { InfoTip } from "./bits";
import { useCampaign } from "./campaign-store";

const inr = new Intl.NumberFormat("en-IN");
const BUDGET_PRESETS = [200_000, 500_000, 1_000_000, 2_500_000];

function Field({
  id,
  label,
  extra,
  children,
}: {
  id: string;
  label: string;
  extra?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-2">
      <div className="flex h-5 items-center justify-between gap-2">
        <Label htmlFor={id} className="eyebrow">
          {label}
        </Label>
        {extra}
      </div>
      {children}
    </div>
  );
}

function Choice<T extends string>({
  id,
  value,
  options,
  onChange,
}: {
  id: string;
  value: T;
  options: Record<T, { label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as T)}>
      <SelectTrigger id={id}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(options) as T[]).map((key) => (
          <SelectItem key={key} value={key}>
            {options[key].label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** `collapsible` pages start with a one-line summary of the brief. */
export function CampaignControls({ collapsible = false }: { collapsible?: boolean }) {
  const { settings, update } = useCampaign();
  const [open, setOpen] = useState(!collapsible);

  return (
    <section aria-label="Campaign controls" className="panel p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow text-primary">Campaign brief</p>
          <p className="truncate text-sm text-muted-foreground">
            {open ? (
              "Every change recalculates the plan instantly."
            ) : (
              <>
                <span className="font-semibold text-foreground">{settings.name || "Untitled"}</span>
                {` · ${formatINRShort(settings.budget)} · ${settings.horizon} days · ${SEGMENTS[settings.segment].label} · ${STYLES[settings.style].label}`}
              </>
            )}
          </p>
        </div>
        {collapsible ? (
          <Button variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
            <SlidersHorizontal />
            {open ? "Hide settings" : "Adjust campaign"}
          </Button>
        ) : null}
      </div>

      <div
        className={cn("mt-4 grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-4", !open && "hidden")}
      >
        <Field id="c-name" label="Campaign name">
          <Input
            id="c-name"
            maxLength={60}
            value={settings.name}
            onChange={(e) => update({ name: e.target.value })}
          />
        </Field>
        <Field id="c-segment" label="Audience segment">
          <Choice<SegmentId>
            id="c-segment"
            value={settings.segment}
            options={SEGMENTS}
            onChange={(segment) => update({ segment })}
          />
        </Field>
        <Field id="c-objective" label="Objective">
          <Choice<ObjectiveId>
            id="c-objective"
            value={settings.objective}
            options={OBJECTIVES}
            onChange={(objective) => update({ objective })}
          />
        </Field>
        <Field id="c-style" label="Creative style">
          <Choice<StyleId>
            id="c-style"
            value={settings.style}
            options={STYLES}
            onChange={(style) => update({ style })}
          />
        </Field>

        <Field id="c-budget" label="Budget (INR)">
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              ₹
            </span>
            <Input
              id="c-budget"
              inputMode="numeric"
              className="pl-7 font-semibold tabular-nums"
              value={settings.budget ? inr.format(settings.budget) : ""}
              placeholder="0"
              onChange={(e) =>
                update({ budget: Number(e.target.value.replace(/\D/g, "").slice(0, 10)) })
              }
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {BUDGET_PRESETS.map((amount) => (
              <Button
                key={amount}
                variant={settings.budget === amount ? "default" : "secondary"}
                size="xs"
                aria-pressed={settings.budget === amount}
                onClick={() => update({ budget: amount })}
              >
                {formatINRShort(amount)}
              </Button>
            ))}
          </div>
        </Field>

        <Field
          id="c-horizon"
          label="Launch horizon"
          extra={<span className="text-sm font-bold tabular-nums">{settings.horizon} days</span>}
        >
          <Slider
            id="c-horizon"
            aria-label="Launch horizon in days"
            className="h-9"
            min={1}
            max={90}
            step={1}
            value={[settings.horizon]}
            onValueChange={([horizon]) => update({ horizon: horizon ?? 14 })}
          />
          <p className="text-xs text-muted-foreground">Trends are scored on launch day.</p>
        </Field>

        <Field
          id="c-threshold"
          label="Minimum relevance"
          extra={
            <span className="flex items-center gap-1 text-sm font-bold tabular-nums">
              {settings.threshold}
              <InfoTip label="minimum relevance">
                Creators scoring below this out of 100 are left out. You can still switch one on by
                hand.
              </InfoTip>
            </span>
          }
        >
          <Slider
            id="c-threshold"
            aria-label="Minimum relevance threshold"
            className="h-9"
            min={0}
            max={95}
            step={1}
            value={[settings.threshold]}
            onValueChange={([threshold]) => update({ threshold: threshold ?? 60 })}
          />
          <p className="text-xs text-muted-foreground">Raise it to be more selective.</p>
        </Field>
      </div>
    </section>
  );
}
