"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  MAX_EXTRACTION_INPUT_LENGTH,
  convertExtractedToWorkloads,
  extractionOutputSchema,
} from "@/lib/ai/extractionSchema";
import type { WorkloadEntry } from "@/types/workload";

const EXAMPLE_DESCRIPTION =
  "We use GPT models for our customer support chatbot. We handle approximately 40,000 chats per month with long system prompts. We also run a nightly job to categorize 200,000 support tickets.";

interface AIExtractorPanelProps {
  onExtracted: (workloads: WorkloadEntry[], summaryNote: string) => void;
}

export function AIExtractorPanel({ onExtracted }: AIExtractorPanelProps) {
  const [description, setDescription] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleExtract = async () => {
    const trimmed = description.trim();
    if (trimmed.length < 10) {
      setErrorMessage(
        "Please describe your AI workload in at least 10 characters before extracting."
      );
      setSuccessMessage(null);
      return;
    }

    setIsExtracting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: trimmed }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { data?: unknown; error?: string }
        | null;

      if (!response.ok || !payload?.data) {
        setErrorMessage(
          payload?.error ??
            "AI extraction failed. Your description is preserved — you can retry or edit workloads manually below."
        );
        return;
      }

      const validated = extractionOutputSchema.safeParse(payload.data);
      if (!validated.success) {
        setErrorMessage(
          "The extraction response failed validation. Your description and existing form data were preserved — please use manual entry below."
        );
        return;
      }

      const { workloads, summaryNote } = convertExtractedToWorkloads(validated.data);
      setSuccessMessage(summaryNote);
      onExtracted(workloads, summaryNote);
    } catch {
      setErrorMessage(
        "Could not connect to the extraction API. Your description and existing form data are preserved — you can continue manually below."
      );
    } finally {
      setIsExtracting(false);
    }
  };

  return (
    <Card className="border-teal-200/80 bg-gradient-to-b from-teal-50/40 to-white">
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0b1220] text-teal-300">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <CardTitle className="text-base text-[#0b1220]">
                Describe Your AI Workload
              </CardTitle>
              <CardDescription className="text-xs text-slate-600">
                Describe how your application uses AI, and TokenTrims will convert
                your description into structured workload information.
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="self-start text-[11px] sm:self-auto">
            Optional AI assistant
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pt-1">
        <div className="space-y-1.5">
          <textarea
            id="ai-workload-description"
            rows={3}
            maxLength={MAX_EXTRACTION_INPUT_LENGTH}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder={`Example: "${EXAMPLE_DESCRIPTION}"`}
            className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            aria-label="Describe Your AI Workload"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <button
              type="button"
              onClick={() => {
                setDescription(EXAMPLE_DESCRIPTION);
                setErrorMessage(null);
              }}
              className="font-medium text-teal-700 underline-offset-2 hover:underline"
            >
              Use example description
            </button>
            <span className="font-mono">
              {description.length.toLocaleString()} /{" "}
              {MAX_EXTRACTION_INPUT_LENGTH.toLocaleString()} chars
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="teal"
            size="sm"
            disabled={isExtracting}
            onClick={handleExtract}
          >
            {isExtracting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Extracting...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Extract Workload with AI
              </>
            )}
          </Button>
          <span className="text-xs text-slate-500">
            Extracted fields are editable and never calculate costs until you confirm.
          </span>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-medium">{errorMessage}</p>
              <p className="mt-0.5 text-amber-800">
                TokenTrims remains fully functional without AI — use the manual workload
                cards below to enter or edit your parameters.
              </p>
            </div>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs text-teal-950"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
            <p>{successMessage}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
