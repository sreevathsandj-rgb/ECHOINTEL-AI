import { Database, Download, Upload } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { TRENDS } from "@/lib/echo/data";
import { csvTemplate, downloadCsv, parseCreatorsCsv, type ImportResult } from "@/lib/echo/csv";
import { INTERESTS, STYLE_DIMENSIONS } from "@/lib/echo/types";
import { useCampaign } from "./campaign-store";

const MAX_BYTES = 1_000_000;

export function DataDialog() {
  const { creators, importCreators, reset } = useCampaign();
  const [mode, setMode] = useState<"add" | "replace">("add");
  const [result, setResult] = useState<ImportResult | null>(null);
  const imported = creators.filter((c) => c.source === "imported").length;

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    let next: ImportResult;
    if (file.size > MAX_BYTES) {
      next = { creators: [], errors: ["The file is larger than 1 MB."] };
    } else {
      try {
        next = parseCreatorsCsv(await file.text());
      } catch {
        next = { creators: [], errors: ["The file could not be read."] };
      }
    }
    input.value = "";
    setResult(next);
    if (next.creators.length) {
      importCreators(next.creators, mode);
      toast.success(`Imported ${next.creators.length} creator(s)`);
    }
  }

  return (
    <Dialog onOpenChange={(open) => !open && setResult(null)}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Database />
          <span className="sr-only sm:not-sr-only">Creator data</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl font-normal">Creator data</DialogTitle>
          <DialogDescription>
            {creators.length} profiles loaded: {creators.length - imported} synthetic, {imported}{" "}
            imported. Imports stay in this browser tab and are cleared on reload.
          </DialogDescription>
        </DialogHeader>

        <fieldset>
          <legend className="eyebrow mb-2">When importing</legend>
          <RadioGroup
            value={mode}
            onValueChange={(v) => setMode(v === "replace" ? "replace" : "add")}
            className="flex flex-wrap gap-5"
          >
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <RadioGroupItem value="add" /> Add to current list
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <RadioGroupItem value="replace" /> Replace current list
            </label>
          </RadioGroup>
        </fieldset>

        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-primary/40 p-6 text-center transition-colors hover:bg-accent/40 focus-within:ring-2 focus-within:ring-ring">
          <Upload className="size-5 text-primary" aria-hidden="true" />
          <span className="text-sm font-semibold">Choose a CSV file</span>
          <span className="text-xs text-muted-foreground">Up to 200 rows, 1 MB</span>
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={onFile} />
        </label>

        {result ? (
          <div role="status" className="rounded-lg border p-3 text-sm">
            <p className={result.creators.length ? "text-success" : "text-destructive"}>
              {result.creators.length
                ? `${result.creators.length} creator(s) imported.`
                : "Nothing was imported."}
              {result.errors.length ? ` ${result.errors.length} problem(s):` : ""}
            </p>
            {result.errors.length ? (
              <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto text-xs text-muted-foreground">
                {result.errors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer font-semibold text-foreground">Column guide</summary>
          <ul className="mt-2 space-y-1.5 leading-relaxed">
            <li>
              platform: Instagram or YouTube. engagement_rate: percent. rate_inr: fee per post.
            </li>
            <li>view_rate (optional): share of followers reached per post, 0.01–1. Default 0.3.</li>
            <li>trend: {TRENDS.map((t) => t.id).join(", ")}.</li>
            <li>audience_interests: Tag:weight pairs split by |. Tags: {INTERESTS.join(", ")}.</li>
            <li>content_styles: same format. Tags: {STYLE_DIMENSIONS.join(", ")}.</li>
          </ul>
        </details>

        <div className="flex flex-wrap justify-between gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => downloadCsv("echointel-creator-template.csv", csvTemplate())}
          >
            <Download />
            Download template
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              reset();
              setResult(null);
              toast.success("Demo campaign restored");
            }}
          >
            Restore demo data
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
